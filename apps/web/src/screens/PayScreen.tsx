/**
 * Manual payment: the player transfers money to the card shown here, uploads
 * the receipt ("chek"), and waits for an admin to confirm. The page polls and
 * moves on by itself as soon as access is granted (approved payment or a free
 * slot granted from the admin panel).
 *
 * Owner mode: if this browser has a remembered, server-verified admin token,
 * an extra button skips the payment (it grants a free slot, recorded as a
 * 0 so'm receipt). Normal players never see it.
 */
import type { GameState } from '@futbolchi/engine';
import { Avatar } from '../art/Avatar';
import { progressTexts } from '../i18n/progress';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatMoney, tx } from '../i18n';
import { adminApi, api, type AppConfig, type RejectReason } from '../state/api';
import { verifiedAdminToken } from '../state/admin';
import { getUserId } from '../state/store';
import { prepareReceipt } from '../state/receiptImage';
import { uiTexts } from '../i18n/ui';
import { IconBack, IconCheck, IconCopy, IconTelegram } from '../components/icons';

type Step = 'loading' | 'instructions' | 'review' | 'rejected' | 'error';

const POLL_MS = 3000;

interface Props {
  name: string;
  onPaid: (entitlementId: string) => void;
  onBack: () => void;
  /** The persona just created (shown as the reason to pay) and a way to make another one. */
  hero?: GameState | null;
  onRestart?: () => void;
}

export function PayScreen({ name, onPaid, onBack, hero, onRestart }: Props) {
  const userId = getUserId();
  const pt = progressTexts();
  const [step, setStep] = useState<Step>('loading');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [reason, setReason] = useState<RejectReason | null>(null);
  const [copied, setCopied] = useState<'card' | 'amount' | null>(null);
  const [dragging, setDragging] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);
  const paid = useRef(onPaid);
  paid.current = onPaid;

  useEffect(() => {
    let alive = true;
    void verifiedAdminToken().then((t) => alive && setAdminToken(t));
    return () => {
      alive = false;
    };
  }, []);

  /** True if the player already has a usable slot (then we leave this page). */
  const checkAccess = useCallback(async (): Promise<boolean> => {
    const { entitlements } = await api.entitlements(userId);
    const free = entitlements.find((e) => e.consumedByPersonaId === null);
    if (free) paid.current(free.id);
    return !!free;
  }, [userId]);

  const init = useCallback(async () => {
    setStep('loading');
    setImage(null);
    setNote(null);
    setReason(null);
    try {
      if (await checkAccess()) return;
      const [cfg, payment] = await Promise.all([api.config(), api.createPayment(userId)]);
      setConfig(cfg);
      setPaymentId(payment.paymentId);
      setAmount(payment.amountMinor);
      const state = await api.paymentState(payment.paymentId);
      setStep(state.proof === 'submitted' ? 'review' : 'instructions');
    } catch {
      setStep('error');
    }
  }, [checkAccess, userId]);

  useEffect(() => {
    void init();
  }, [init]);

  // Poll for a decision (or a free slot from the admin panel).
  useEffect(() => {
    if (step !== 'instructions' && step !== 'review') return;
    let alive = true;
    const id = setInterval(async () => {
      try {
        if (await checkAccess()) return;
        if (!alive || !paymentId || step !== 'review') return;
        const state = await api.paymentState(paymentId);
        if (alive && state.status === 'failed') {
          // A rejected payment is closed; open a new one so the player can send another receipt here.
          const next = await api.createPayment(userId);
          if (!alive) return;
          setPaymentId(next.paymentId);
          setAmount(next.amountMinor);
          setNote(state.note);
          setReason(state.reason);
          setImage(null);
          setStep('rejected');
        }
      } catch {
        /* temporary network error: keep polling */
      }
    }, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [step, paymentId, checkAccess, userId]);

  /** Phone photos are shrunk before upload, so the receipt reaches the admin in seconds. */
  const pick = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return;
    setPreparing(true);
    const r = await prepareReceipt(file);
    setPreparing(false);
    if ('error' in r) return setFileError(r.error === 'too_big' ? tx.payFileTooBig : tx.payFileBad);
    setImage(r.dataUrl);
  };

  const submit = async () => {
    if (!paymentId || !image || sending) return;
    setSending(true);
    setFileError(null);
    try {
      await api.uploadProof(paymentId, userId, image);
      setStep('review');
    } catch {
      setFileError(tx.serverDown);
    } finally {
      setSending(false);
    }
  };

  const copy = async (what: 'card' | 'amount') => {
    const text = what === 'card' ? config?.card?.number.replace(/\s/g, '') : amount !== null ? String(amount / 100) : null;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked: the value is still visible to copy by hand */
    }
  };

  const skip = async () => {
    if (!adminToken || skipping) return;
    setSkipping(true);
    try {
      const { entitlement } = await adminApi(adminToken).grant(userId);
      paid.current(entitlement.id);
    } catch {
      setFileError(tx.serverDown);
      setSkipping(false);
    }
  };

  const u = uiTexts();
  const money = amount !== null ? formatMoney(amount) : config ? formatMoney(config.product.amountMinor) : '—';
  const [moneyNum, ...moneyUnit] = money.split(/\s(?=\D)/);
  const sent = step === 'review';
  const picked = !!image;
  const adminSkip = adminToken && step !== 'loading' && (
    <button type="button" className="admin-skip" disabled={skipping} onClick={skip} title={tx.payAdminSkipHint}>
      ★ {tx.payAdminSkip}
    </button>
  );
  const ask = config?.contact && (
    <a className="pay-ask" href={config.contact} target="_blank" rel="noopener noreferrer">
      <IconTelegram size={17} /> {u.payAsk}
    </a>
  );

  return (
    <div className="screen pay2">
      <header className="pay2-bar">
        <button type="button" className="pay2-back" onClick={onBack} aria-label={tx.back}>
          <IconBack />
        </button>
        <h1 className="px-title">{u.payHeader}</h1>
      </header>

      <div className="pay2-body">
        <section className="c-card pay2-hero">
          {hero && (
            <span className="pay2-face">
              <Avatar appearance={hero.persona.appearance} kit={hero.clubs[hero.persona.clubId]?.color ?? '#6CABDD'} scale={1.5} className="pc-avatar" />
            </span>
          )}
          <div className="pay2-hero-main">
            <b>{tx.payHello(name)}</b>
            <p className="pay2-price">
              <span>{moneyNum}</span> {moneyUnit.join(' ')} · {u.payOnce}
            </p>
            {hero && onRestart && (
              <button type="button" className="link pay2-restart" onClick={onRestart}>
                {pt.paywallRestart}
              </button>
            )}
          </div>
        </section>

        {step === 'loading' && <p className="muted pay2-note">{tx.loading}</p>}
        {step === 'error' && (
          <div className="c-card pay2-note">
            <p className="error">{tx.serverDown}</p>
            <button type="button" className="ghost-btn" onClick={() => void init()}>
              {tx.payRetry}
            </button>
          </div>
        )}
        {step === 'rejected' && (
          <div className="pay-alert" role="alert">
            <strong>{tx.payRejectedTitle}</strong>
            <span>{reason ? tx.payRejectedNote(tx.payRejectReasons[reason]) : note ? tx.payRejectedNote(note) : tx.payRejectedHint}</span>
          </div>
        )}

        {step !== 'loading' && step !== 'error' && (
          <ol className="pay2-steps">
            <li className={`c-card ${picked || sent ? 'done' : 'now'}`}>
              <p className="ps-title">
                <span className="ps-num">{picked || sent ? <IconCheck /> : 1}</span>
                {u.payStep1(money)}
              </p>
              {config?.card ? (
                <div className="ps-card">
                  <div>
                    <b>{config.card.number}</b>
                    <small>
                      {tx.payCardHolder}: {config.card.holder}
                    </small>
                  </div>
                  <button type="button" className="ps-copy" onClick={() => copy('card')}>
                    <IconCopy /> {copied === 'card' ? tx.payCopied : tx.payCopy}
                  </button>
                </div>
              ) : (
                <p className="error">{tx.payNoCard}</p>
              )}
              {!sent && <p className="ps-hint">{tx.payExactHint}</p>}
            </li>

            <li className={`c-card ${sent ? 'done' : picked ? 'now' : ''}`}>
              <p className="ps-title">
                <span className="ps-num">{sent ? <IconCheck /> : 2}</span>
                {u.payStep2}
              </p>
              {!sent && (
                <label
                  className={`ps-upload ${image ? 'has-file' : ''} ${dragging ? 'drag' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    void pick(e.dataTransfer.files?.[0]);
                  }}
                >
                  <input type="file" accept="image/*" onChange={(e) => void pick(e.target.files?.[0])} />
                  {image ? <img src={image} alt="" /> : <span className="ps-plus" aria-hidden>{preparing ? '…' : '+'}</span>}
                  <span className="ps-up-text">
                    <b>{preparing ? tx.payPreparing : image ? u.payReceiptOk : tx.payChoose}</b>
                    <small>{image ? tx.payChange : tx.payFileHint}</small>
                  </span>
                </label>
              )}
              {fileError && <p className="error">{fileError}</p>}
            </li>

            <li className={`c-card ${sent ? 'now' : ''}`}>
              <p className="ps-title">
                <span className="ps-num">{sent ? <span className="dot-pulse" aria-hidden /> : 3}</span>
                {sent ? tx.payReviewTitle : u.payStep3}
              </p>
              <p className="ps-hint">{sent ? tx.payReviewText : u.payStep3Text}</p>
              {sent && image && <img className="ps-proof" src={image} alt="" />}
            </li>
          </ol>
        )}

        {step !== 'review' && (
          <div className="pay2-perks">
            <p className="eyebrow-s">{u.payIncludes(money)}</p>
            <p>
              {u.payPerks.map((x) => (
                <span key={x} className="chip perk">
                  {x}
                </span>
              ))}
            </p>
          </div>
        )}
      </div>

      <footer className="pay2-foot">
        {adminSkip}
        {(step === 'instructions' || step === 'rejected') && (
          <button type="button" className="go-btn" disabled={!image || sending || preparing} onClick={submit}>
            {sending ? tx.paySending : tx.paySubmit}
          </button>
        )}
        {(step === 'review' || step === 'error') && (
          <button type="button" className="ghost-btn" onClick={onBack}>
            {tx.payBackToMenu}
          </button>
        )}
        {ask}
      </footer>
    </div>
  );
}
