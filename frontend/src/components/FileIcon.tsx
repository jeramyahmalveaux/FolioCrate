import type { DocumentSummary } from '../api/fileApi';
import { fileKind } from '../utils/documents';
import Icon from './Icon';
export default function FileIcon({ document, large = false }: {
    document: DocumentSummary;
    large?: boolean;
}) {
    const kind = fileKind(document);
    return <span className={`file-icon ${kind}${large ? ' large' : ''}`}><Icon name={kind === 'image' ? 'image' : 'file'} size={large ? 48 : 27}/></span>;
}
