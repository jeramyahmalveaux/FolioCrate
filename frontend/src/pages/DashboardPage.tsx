import { useEffect, useState, useRef } from "react";
import type { AuthUser } from "../api/authApi";
import { getDocuments, uploadDocument, downloadDocument, deleteDocument } from "../api/fileApi";
import type { DocumentSummary } from "../api/fileApi";
import { logoutUser } from "../api/authApi";

interface DashboardPageProps {
  user: AuthUser;
  onLogout: () => void;
}

export default function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    getDocuments()
      .then((data) => {
        if (!cancelled) setDocuments(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");

    try {
      await logoutUser();
      onLogout();
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out",
      );
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleUpload() {
    if (!selectedFile || uploading) return;

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const uploadedDocument = await uploadDocument(selectedFile);

      setDocuments((previousDocuments) => [
        uploadedDocument,
        ...previousDocuments,
      ]);

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setUploadSuccess("Document uploaded successfully!");
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(document: DocumentSummary) {
    setDownloadingId(document.id);
    setActionError('');

    try {
      await downloadDocument(document);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Download failed'
      );
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete(document: DocumentSummary) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.originalFilename}"?`
    );

    if (!confirmed) return;

    setDeletingId(document.id);
    setActionError('');

    try {
      await deleteDocument(document.id);

      setDocuments((previousDocuments) =>
        previousDocuments.filter((item) => item.id !== document.id)
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Deletion failed'
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main>
      <h1>FolioCrate Dashboard</h1>
      <p>Signed in as {user.email}</p>
      <button type="button" onClick={handleLogout} disabled={loggingOut}>
        {loggingOut ? "Signing out..." : "Log Out"}
      </button>

      {logoutError && <p role="alert">{logoutError}</p>}

      <section>
        <h2>Upload Document</h2>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
          onChange={(event) => {
            setSelectedFile(event.target.files?.[0] ?? null);
          }}
        />

        <button
          type="button"
          onClick={handleUpload}
          disabled={!selectedFile || uploading}
        >
          {uploading ? "Uploading..." : "Upload Document"}
        </button>

        {uploadError && <p role="alert">{uploadError}</p>}

        {uploadSuccess && <p role="status">{uploadSuccess}</p>}
      </section>

      <h2>Your Documents</h2>

      {loading && <p>Loading documents...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && documents.length === 0 && (
        <p>You haven't uploaded any documents yet.</p>
      )}

      {!loading && !error && documents.length > 0 && (
        <ul>
          {documents.map((document) => (
            <li key={document.id}>
              <strong>{document.originalFilename}</strong>
              {' — '}
              {(document.sizeBytes / 1024).toFixed(1)} KB

              <button
                type="button"
                onClick={() => handleDownload(document)}
                disabled={downloadingId === document.id}
              >
                {downloadingId === document.id ? 'Downloading...' : 'Download'}
              </button>

              <button
                type="button"
                onClick={() => handleDelete(document)}
                disabled={deletingId === document.id}
              >
                {deletingId === document.id ? 'Deleting...' : 'Delete'}
              </button>
            </li>
          ))}
        </ul>
        
      )}
      {actionError && <p role="alert">{actionError}</p>}
    </main>
  );
}
