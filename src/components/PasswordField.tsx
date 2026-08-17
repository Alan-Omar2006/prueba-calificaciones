import { useState } from "react";
import PasswordChecklist from "./PasswordChecklist";

type PasswordFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minLength?: number;
  required?: boolean;
  showRequirements?: boolean;
  requirementsValue?: string;
  requirementsConfirmValue?: string;
};

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <path
        d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      {hidden && (
        <path
          d="M4 20 20 4"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

export default function PasswordField({
  label,
  value,
  onChange,
  minLength,
  required,
  showRequirements,
  requirementsValue,
  requirementsConfirmValue,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const shouldShowRequirements = showRequirements && focused;

  return (
    <label>
      {label}
      <div className="password-field">
        <input
          type={visible ? "text" : "password"}
          minLength={minLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => setFocused(false)}
          onFocus={() => setFocused(true)}
          required={required}
        />
        <button
          aria-label={visible ? "Ocultar contrasena" : "Mostrar contrasena"}
          className="password-toggle"
          type="button"
          onClick={() => setVisible((actual) => !actual)}
        >
          <EyeIcon hidden={visible} />
        </button>
        {shouldShowRequirements && (
          <div className="password-requirements-popover">
            <PasswordChecklist
              value={requirementsValue ?? value}
              confirmValue={requirementsConfirmValue}
            />
          </div>
        )}
      </div>
    </label>
  );
}
