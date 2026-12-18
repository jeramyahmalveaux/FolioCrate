import type { ReactNode } from 'react';
import Icon from './Icon';
export default function AuthLayout({ children }: {
    children: ReactNode;
}) {
    return <main className="auth-layout"><section className="auth-story" aria-label="Welcome to FolioCrate"><a className="brand" href="/">FolioCrate<span className="brand-dot">.</span></a><div className="auth-story-content"><span className="eyebrow">A LITTLE SPACE. A CLEARER MIND.</span><h1>Everything important.<br />All together.</h1><p>A thoughtful home for your documents.<br />Easy to find. Ready when you need them.</p><div className="auth-art" aria-hidden="true"><div className="art-sheet sheet-back"><span /><span /><span /></div><div className="art-sheet sheet-front"><span className="art-file"><Icon name="file" size={36}/></span><span /><span /><span /><div className="art-check"><Icon name="check" size={20}/></div></div><span className="art-caption">A place for every document.</span></div></div><p className="auth-story-footer">Your files, with a little more order.</p></section><section className="auth-form-side"><div className="auth-card">{children}</div><p className="auth-footer">PDFs, Word documents, and images. One organized space.</p></section></main>;
}
