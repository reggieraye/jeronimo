import { SERVICES, type KeyEntry, type KeyStatus, type Service } from '../../../shared/types';

export const SERVICE_NAMES: Record<Service, string> = {
  languageModel: 'Language model',
  textToSpeech: 'Text to speech',
  speechToText: 'Speech to text',
  pronunciation: 'Pronunciation scoring',
};

/** Four key fields. A key already stored is never shown again, only reported as stored. */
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
      {SERVICES.map((service) => (
        <label key={service} className="labeled">
          <span className="t-label">{SERVICE_NAMES[service]}</span>
          <input
            className="field"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={status?.[service] ? 'A key is stored. Type to replace it.' : 'No key yet'}
            value={values[service] ?? ''}
            onChange={(event) => onChange({ ...values, [service]: event.target.value })}
          />
        </label>
      ))}
    </>
  );
}
