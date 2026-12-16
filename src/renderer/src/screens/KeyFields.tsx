import { useEffect, useRef, useState } from 'react';
import { PROVIDERS, defaultProvider, providerLabel, type Provider } from '../../../shared/providers';
import { SERVICES, type KeyChoice, type KeyStatus, type Service } from '../../../shared/types';
import { bridge } from '../bridge';

export const SERVICE_NAMES: Record<Service, string> = {
  languageModel: 'Language model',
  textToSpeech: 'Text to speech',
  speechToText: 'Speech to text',
  pronunciation: 'Pronunciation scoring',
};

/**
 * One key. Pasting it, pressing Enter, or leaving the field tries it with the
 * provider. The field dims while that happens. A key that is accepted is handed
 * on to be stored, and the field shows a check. One that is refused stays in the
 * field with the reason under it.
 */
function KeyField({
  service,
  provider,
  stored,
  onAccept,
  onBusy,
}: {
  service: Service;
  provider: Provider;
  stored: boolean;
  onAccept: (choice: KeyChoice) => Promise<void>;
  onBusy: (busy: boolean) => void;
}) {
  const [key, setKey] = useState('');
  const [region, setRegion] = useState('');
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');
  /** The last key tried, so that leaving the field does not try it again. */
  const tried = useRef('');

  const attempt = async (wanted: string, place: string) => {
    const choice: KeyChoice = { provider: provider.id, key: wanted.trim(), ...(provider.needsRegion ? { region: place.trim() } : {}) };
    const same = JSON.stringify(choice);
    if (checking || !choice.key || (provider.needsRegion && !choice.region) || tried.current === same) return;
    tried.current = same;
    setChecking(true);
    onBusy(true);
    setNote('Checking the key.');
    try {
      const { refused, problem } = await bridge().tryKey(service, choice);
      if (refused) {
        setNote(`${problem} This key was not stored.`);
        return;
      }
      await onAccept(choice);
      setKey('');
      setRegion('');
      tried.current = '';
      setNote(problem ? `The key is stored, but it could not be checked. ${problem}` : `${provider.name} accepted the key.`);
    } catch (error) {
      tried.current = '';
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setChecking(false);
      onBusy(false);
    }
  };

  return (
    <>
      <div className={`key-field${checking ? ' checking' : ''}`}>
        <input
          className="field"
          type="password"
          autoComplete="off"
          spellCheck={false}
          disabled={checking}
          aria-label={`${SERVICE_NAMES[service]} key`}
          placeholder={stored ? 'A key is stored. Paste another to replace it.' : 'Paste the key here'}
          value={key}
          onChange={(event) => setKey(event.target.value)}
          onPaste={(event) => {
            event.preventDefault();
            const pasted = event.clipboardData.getData('text').trim();
            setKey(pasted);
            void attempt(pasted, region);
          }}
          onBlur={() => void attempt(key, region)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void attempt(key, region);
          }}
        />
        {stored && !key && (
          <svg className="check" viewBox="0 0 20 20" role="img" aria-label="A key is stored">
            <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        )}
      </div>
      {provider.needsRegion && key && (
        <input
          className={`field${checking ? ' checking' : ''}`}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          disabled={checking}
          aria-label={`${SERVICE_NAMES[service]} region`}
          placeholder="Region of the key, for example eastus"
          value={region}
          onChange={(event) => setRegion(event.target.value)}
          onBlur={() => void attempt(key, region)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void attempt(key, region);
          }}
        />
      )}
      {note && (
        <p className="t-gloss" role="status">
          {note}
        </p>
      )}
    </>
  );
}

/**
 * For each service, a choice of provider, a link to the page where that
 * provider's key is made, and a field for the key. A key already stored is
 * never shown again, only reported as stored.
 */
export function KeyFields({
  status,
  onAccept,
  onBusy,
}: {
  /** The provider whose key is stored for each service. */
  status?: KeyStatus;
  onAccept: (service: Service, choice: KeyChoice) => Promise<void>;
  /** Told when a key is being checked, and when none is. */
  onBusy?: (busy: boolean) => void;
}) {
  const [picked, setPicked] = useState<Partial<Record<Service, string>>>({});
  const [checks, setChecks] = useState(0);
  useEffect(() => onBusy?.(checks > 0), [checks, onBusy]);

  return (
    <>
      {SERVICES.map((service) => {
        const providers = PROVIDERS[service];
        const stored = status?.[service] ?? null;
        const chosen = picked[service] ?? stored ?? defaultProvider(service).id;
        const provider = providers.find((p) => p.id === chosen) ?? defaultProvider(service);
        return (
          <div key={service} className="setting">
            <span className="t-label">{SERVICE_NAMES[service]}</span>
            <div className="row">
              <select
                className="select"
                aria-label={`${SERVICE_NAMES[service]} provider`}
                value={provider.id}
                onChange={(event) => setPicked({ ...picked, [service]: event.target.value })}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id} disabled={!p.available}>
                    {providerLabel(p)}
                  </option>
                ))}
              </select>
              <button type="button" className="quiet" onClick={() => void bridge().openExternal(provider.url)}>
                Get a key from {provider.name}
              </button>
            </div>
            <KeyField
              key={provider.id}
              service={service}
              provider={provider}
              stored={stored === provider.id}
              onAccept={(choice) => onAccept(service, choice)}
              onBusy={(busy) => setChecks((n) => n + (busy ? 1 : -1))}
            />
          </div>
        );
      })}
    </>
  );
}
