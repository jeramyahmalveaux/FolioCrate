import type { DocumentSummary } from '../api/fileApi';
import { formatDate, formatFileSize } from '../utils/documents';
import FileIcon from './FileIcon';

interface Props {
  document: DocumentSummary;
  selected: boolean;
  onSelect: (trigger: HTMLButtonElement) => void;
}

export default function FileCard({ document, selected, onSelect }: Props) {
  return (
    <button
      className={`file-card${selected ? ' selected' : ''}`}
      onClick={event => onSelect(event.currentTarget)}
      aria-pressed={selected}
    >
      <FileIcon document={document} />
      <span className="file-card-text">
        <strong title={document.originalFilename}>{document.originalFilename}</strong>
        <span>
          {formatFileSize(document.sizeBytes)}
          <span className="file-dot">·</span>
          {formatDate(document.uploadedAt)}
        </span>
      </span>
    </button>
  );
}
