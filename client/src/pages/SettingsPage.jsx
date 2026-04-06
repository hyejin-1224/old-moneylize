import { useRef, useState } from 'react';
import { exportData, importData } from '../api/backupApi.js';
import styles from './SettingsPage.module.css';

export default function SettingsPage() {
  const fileInputRef = useRef(null);
  const [importStatus, setImportStatus] = useState(null);

  const handleExport = async () => {
    try {
      const blob = await exportData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `monelyze-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportStatus(null);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const result = await importData(payload);
      setImportStatus({
        type: 'success',
        message: `${result.imported}건 추가, ${result.skipped}건 중복 건너뜀 (전체 ${result.total}건)`,
      });
    } catch (err) {
      const isJsonError = err instanceof SyntaxError;
      setImportStatus({
        type: 'error',
        message: isJsonError ? '올바른 JSON 파일이 아닙니다.' : err.message,
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>설정</h1>
      </header>

      <div className={styles.content}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>데이터 백업</h2>
          <p className={styles.sectionDesc}>
            거래 내역을 JSON 파일로 내보내거나 가져올 수 있습니다.
            가져오기는 기존 데이터에 병합됩니다.
          </p>

          <div className={styles.actions}>
            <div className={styles.actionItem}>
              <div className={styles.actionInfo}>
                <p className={styles.actionTitle}>내보내기 (Export)</p>
                <p className={styles.actionDesc}>전체 거래 내역을 JSON 파일로 다운로드합니다.</p>
              </div>
              <button className={styles.btnPrimary} onClick={handleExport}>
                내보내기
              </button>
            </div>

            <div className={styles.divider} />

            <div className={styles.actionItem}>
              <div className={styles.actionInfo}>
                <p className={styles.actionTitle}>가져오기 (Import)</p>
                <p className={styles.actionDesc}>JSON 파일로부터 거래 내역을 기존 데이터에 병합합니다.</p>
              </div>
              <button
                className={styles.btnSecondary}
                onClick={() => fileInputRef.current?.click()}
              >
                파일 선택
              </button>
              <input
                ref={fileInputRef}
                type='file'
                accept='.json'
                style={{ display: 'none' }}
                onChange={handleImport}
              />
            </div>
          </div>

          {importStatus && (
            <p className={`${styles.statusMsg} ${styles[importStatus.type]}`}>
              {importStatus.message}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
