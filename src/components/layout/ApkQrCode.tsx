import React, { useEffect, useState } from 'react';
import { Download, QrCode, Smartphone, X, ChevronDown } from 'lucide-react';

interface ApkManifest {
  versionName: string;
  sizeLabel: string;
  downloadUrl: string;
  sha256?: string;
}

const PERMANENT_APK_URL =
  'https://github.com/nirmalya-ghosh/PRANSETU/releases/latest/download/PRANSETU-latest.apk';
const MANIFEST_URL =
  'https://raw.githubusercontent.com/nirmalya-ghosh/PRANSETU/main/web/public/assets/apk-manifest.json';

const DEFAULT_MANIFEST: ApkManifest = {
  versionName: '1.3.0-dev',
  sizeLabel: '44.3 MB',
  downloadUrl: PERMANENT_APK_URL,
};

export const ApkQrCode: React.FC<{ collapsed?: boolean }> = ({ collapsed = false }) => {
  const [expanded, setExpanded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [manifest, setManifest] = useState<ApkManifest>(DEFAULT_MANIFEST);

  useEffect(() => {
    let active = true;
    fetch(`${MANIFEST_URL}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.versionName === 'string') {
          setManifest({
            versionName: data.versionName,
            sizeLabel: data.sizeLabel || DEFAULT_MANIFEST.sizeLabel,
            downloadUrl: PERMANENT_APK_URL,
            sha256: data.sha256,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const apkUrl = manifest.downloadUrl;
  const qrImageUrl = '/assets/pransetu-latest-qr.png';

  if (collapsed) {
    return (
      <>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full flex items-center justify-center py-2.5 rounded-xl text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title={`Download PRANSETU Android APK v${manifest.versionName} (QR Code)`}
        >
          <QrCode className="w-4 h-4" />
        </button>

        {modalOpen && (
          <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
            <div className="relative z-10 w-full max-w-xs glass-card rounded-2xl p-5 space-y-4 animate-scale-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-secondary" />
                  <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                    PRANSETU v{manifest.versionName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex justify-center p-3 rounded-xl bg-white border border-outline-variant">
                <img src={qrImageUrl} alt={`Scan to download PRANSETU v${manifest.versionName}`} className="w-44 h-44 rounded-lg" />
              </div>
              <a
                href={apkUrl}
                download="PRANSETU-latest.apk"
                className="w-full py-2.5 rounded-xl bg-secondary/15 hover:bg-secondary/25 border border-secondary/35 text-secondary text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download Latest APK ({manifest.sizeLabel})
              </a>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-all border cursor-pointer ${
          expanded
            ? 'bg-primary/12 border-primary/35 text-primary'
            : 'bg-surface-container-lowest/70 border-outline-variant hover:border-primary/40 text-on-surface'
        }`}
      >
        <span className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-primary" />
          <span>Citizen APK v{manifest.versionName}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
      </button>

      <div
        className={`overflow-hidden transition-all duration-300 ease-out ${
          expanded ? 'max-h-[420px] opacity-100 mt-2' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest/80 p-3 space-y-2.5">
          <div className="flex justify-center">
            <div className="relative rounded-xl overflow-hidden bg-white p-2 border border-outline-variant">
              <img src={qrImageUrl} alt={`Scan to download PRANSETU v${manifest.versionName}`} className="w-[136px] h-[136px] rounded" loading="eager" />
            </div>
          </div>
          <p className="text-[10px] text-center text-on-surface-variant">
            Permanent QR — always downloads latest build (v{manifest.versionName})
          </p>
          <a
            href={apkUrl}
            download="PRANSETU-latest.apk"
            className="w-full py-2 rounded-lg bg-secondary/15 hover:bg-secondary/25 border border-secondary/35 text-secondary text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download APK ({manifest.sizeLabel})
          </a>
        </div>
      </div>
    </div>
  );
};
