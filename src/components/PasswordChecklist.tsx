type PasswordChecklistProps = {
  value: string;
  confirmValue?: string;
};

type Requirement = {
  label: string;
  valid: boolean;
};

export const PASSWORD_SEGURA_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export const PASSWORD_SEGURA_MENSAJE =
  "La contrasena debe tener minimo 8 caracteres, una mayuscula, una minuscula, un numero y un simbolo.";

export default function PasswordChecklist({
  value,
  confirmValue,
}: PasswordChecklistProps) {
  const requirements: Requirement[] = [
    { label: "Minimo 8 caracteres", valid: value.length >= 8 },
    { label: "Una mayuscula", valid: /[A-Z]/.test(value) },
    { label: "Una minuscula", valid: /[a-z]/.test(value) },
    { label: "Un numero", valid: /\d/.test(value) },
    { label: "Un simbolo", valid: /[^A-Za-z0-9]/.test(value) },
  ];

  if (confirmValue !== undefined) {
    requirements.push({
      label: "Las contrasenas coinciden",
      valid: Boolean(value) && value === confirmValue,
    });
  }

  return (
    <ul className="password-checklist" aria-label="Requisitos de contrasena">
      {requirements.map((requirement) => (
        <li
          className={requirement.valid ? "password-rule done" : "password-rule"}
          key={requirement.label}
        >
          <span className="password-rule-icon">
            {requirement.valid ? "OK" : ""}
          </span>
          {requirement.label}
        </li>
      ))}
    </ul>
  );
}
