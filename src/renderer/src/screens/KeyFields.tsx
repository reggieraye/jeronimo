import { PROVIDERS, defaultProvider, providerLabel } from '../../../shared/providers';
import { SERVICES, type KeyEntry, type KeyStatus, type Service } from '../../../shared/types';
import { bridge } from '../bridge';

export const SERVICE_NAMES: Record<Service, string> = {
  languageModel: 'Language model',
  textToSpeech: 'Text to speech',
  speechToText: 'Speech to text',
  pronunciation: 'Pronunciation scoring',
};

/**
 * For each service, a choice of provider, a link to the page where that
 * provider's key is bought, and a field for the key. A key already stored is
 * never shown again, only reported as stored.
 */
export function KeyFields({
  values,
  status,
  onChange,
}: {
  values: KeyEntry;
  status?: KeyStatus;
  onChange: (values: KeyEntry) => void;
}) {
  return (
    <>
      {SERVICES.map((service) => {
        const providers = PROVIDERS[service];
        const stored = status?.[service] ?? null;
        const chosen = values[service]?.provider ?? stored ?? defaultProvider(service).id;
        const provider = providers.find((p) => p.id === chosen) ?? defaultProvider(service);
        const key = values[service]?.key ?? '';
        return (
          <div key={service} className="setting">
            <span className="t-label">{SERVICE_NAMES[service]}</span>
            <div className="row">
              <select
                className="select"
                aria-label={`${SERVICE_NAMES[service]} provider`}
                value={provider.id}
                onChange={(event) => onChange({ ...values, [service]: { provider: event.target.value, key } })}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {providerLabel(p)}
                  </option>
                ))}
              </select>
              <button type="button" className="quiet" onClick={() => void bridge().openExternal(provider.url)}>
                Get a key from {provider.name}
              </button>
            </div>
            <input
              className="field"
              type="password"
              autoComplete="off"
              spellCheck={false}
              aria-label={`${SERVICE_NAMES[service]} key`}
              placeholder={stored === provider.id ? 'A key is stored. Type to replace it.' : 'Key'}
              value={key}
              onChange={(event) => onChange({ ...values, [service]: { provider: provider.id, key: event.target.value } })}
            />
          </div>
        );
      })}
    </>
  );
}
