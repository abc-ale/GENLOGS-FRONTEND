import React, { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Ícono a la izquierda del campo. Con `null` no se muestra ninguno. */
  icon?: React.ReactNode;
  /**
   * Estilo compacto, igual al de los demás campos de los formularios internos
   * (por ejemplo, Usuarios). Sin él se usa el estilo de las pantallas de acceso.
   */
  compacto?: boolean;
}

export function PasswordInput({
  icon = <Lock size={18} />,
  compacto = false,
  placeholder,
  className = "",
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const etiquetaBoton = showPassword ? "Ocultar contraseña" : "Mostrar contraseña";

  const estilo = compacto
    ? "w-full rounded-md border py-2 pr-10 text-sm"
    : "w-full rounded-xl border border-input bg-card py-2.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground placeholder:font-light focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all";

  return (
    <div className="relative flex items-center w-full">
      {icon && (
        <span className="absolute left-3.5 text-muted-foreground pointer-events-none flex items-center justify-center">
          {icon}
        </span>
      )}
      <input
        type={showPassword ? "text" : "password"}
        placeholder={placeholder}
        {...props}
        className={`${estilo} ${icon ? "pl-10" : "pl-3"} ${className}`}
      />
      <button
        type="button"
        onClick={() => setShowPassword(!showPassword)}
        aria-label={etiquetaBoton}
        aria-pressed={showPassword}
        title={etiquetaBoton}
        className="absolute right-3.5 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:text-foreground flex items-center justify-center"
      >
        {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}
