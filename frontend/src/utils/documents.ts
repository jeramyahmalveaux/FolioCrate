import type { DocumentSummary } from '../api/fileApi';
export function formatFileSize(bytes: number) {
    if (bytes === 0)
        return '0 B';
    const unit = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), 3);
    return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: unit ? 2 : 0 }).format(bytes / 1024 ** unit)} ${['B', 'KB', 'MB', 'GB'][unit]}`;
}
export function formatDate(date: string) {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? 'Date unavailable' : parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
export function fileKind(document: DocumentSummary): 'pdf' | 'image' | 'word' | 'file' {
    if (document.contentType === 'application/pdf')
        return 'pdf';
    if (['image/png', 'image/jpeg'].includes(document.contentType))
        return 'image';
    if (['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(document.contentType))
        return 'word';
    return 'file';
}
export const typeLabels = { pdf: 'PDF document', image: 'Image', word: 'Word document', file: 'Document' };
export function getDocumentStats(documents: DocumentSummary[], now = Date.now()) {
    return {
        total: documents.length,
        sizeBytes: documents.reduce((sum, file) => sum + file.sizeBytes, 0),
        recent: documents.filter(file => {
            const time = Date.parse(file.uploadedAt);
            return time <= now && time >= now - 7 * 86400000;
        }).length,
    };
}
export function searchDocuments(documents: DocumentSummary[], query: string) {
    const search = query.trim().toLowerCase();
    return documents.filter(file => file.originalFilename.toLowerCase().includes(search))
        .sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt));
}
export function validateUpload(file: File): string | null {
    if (!/\.(pdf|docx?|png|jpe?g)$/i.test(file.name))
        return 'Choose a PDF, Word document, PNG, or JPEG image.';
    if (file.size > 10 * 1024 * 1024)
        return 'This file is too large. The maximum size is 10 MB.';
    if (!file.size)
        return 'This file is empty. Please choose another file.';
    return null;
}
