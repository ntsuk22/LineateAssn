import { useId, type InputHTMLAttributes } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** The server refused this value although the browser accepted it. */
  isInvalid: boolean;
}

/** A required field. The browser checks it first, and the server always checks it again. */
export function TextField({ label, isInvalid, ...inputProps }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        required
        aria-invalid={isInvalid}
        aria-describedby={isInvalid ? errorId : undefined}
        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 aria-invalid:border-red-600"
      />
      {isInvalid && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          Please enter a valid value.
        </p>
      )}
    </div>
  );
}
