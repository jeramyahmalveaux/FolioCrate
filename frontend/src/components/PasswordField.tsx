import { useState } from 'react';
import Icon from './Icon';
export default function PasswordField({ id, label = 'Password', value, onChange, autoComplete, minLength }: {
    id: string;
    label?: string;
    value: string;
    onChange: (value: string) => void;
    autoComplete: string;
    minLength?: number;
}) {
    const [visible, setVisible] = useState(false);
    return <div className="form-field"><label htmlFor={id}>{label}</label><div className="password-input"><input id={id} type={visible ? 'text' : 'password'} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} minLength={minLength} required placeholder={label === 'Password' ? 'Enter your password' : 'Re-enter your password'}/><button type="button" className="icon-button" aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}><Icon name="eye" size={19}/></button></div></div>;
}
