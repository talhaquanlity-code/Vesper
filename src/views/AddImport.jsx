import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Check, AlertCircle, AlertTriangle, FileText, ArrowRight, Download } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import {
  parseCSV,
  guessColumnMapping,
  validateCSVRows,
  generateFailedRowsCSV,
  generateSampleCSV,
  CSV_FIELDS
} from '../engine/csv.js';
import { findDuplicateVendor } from '../engine/validation.js';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function AddImport() {
  const { today, bulkAddContracts, setView, enrichedContracts = [] } = useRadar();
  const [currentStep, setCurrentStep] = useState('upload'); // 'upload' | 'match' | 'review'
  const [csvFile, setCsvFile] = useState(null);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [csvDataRows, setCsvDataRows] = useState([]);
  const [columnMapping, setColumnMapping] = useState({});
  const [datePreference, setDatePreference] = useState('DMY');
  const [validationReport, setValidationReport] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [importedCount, setImportedCount] = useState(null);
  const [skippedCount, setSkippedCount] = useState(0);
  const [isImporting, setIsImporting] = useState(false);

  const isReduced = prefersReducedMotion();

  const duplicateMatches = useMemo(() => {
    if (!validationReport?.validRows?.length) return [];
    return validationReport.validRows.filter(row => findDuplicateVendor(row.vendor_name, enrichedContracts));
  }, [validationReport, enrichedContracts]);

  const handleFile = (file) => {
    if (!file) return;
    setCsvFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const parsed = parseCSV(text);
      if (parsed.length > 0) {
        const headers = parsed[0];
        const dataRows = parsed.slice(1);
        setCsvHeaders(headers);
        setCsvDataRows(dataRows);
        const guessed = guessColumnMapping(headers);
        setColumnMapping(guessed);
        const report = validateCSVRows(dataRows, guessed, datePreference, today);
        setValidationReport(report);
        setCurrentStep('match');
        haptics.impactLight();
      }
    };
    reader.readAsText(file);
  };

  const handleMappingChange = (fieldKey, columnIndex) => {
    const updated = {
      ...columnMapping,
      [fieldKey]: columnIndex === '' ? undefined : parseInt(columnIndex, 10)
    };
    setColumnMapping(updated);
    if (csvDataRows.length > 0) {
      const report = validateCSVRows(csvDataRows, updated, datePreference, today);
      setValidationReport(report);
    }
  };

  const handleConfirmImport = async () => {
    if (!validationReport || validationReport.validRows.length === 0 || isImporting) return;
    setIsImporting(true);
    try {
      const res = await bulkAddContracts(validationReport.validRows);
      setImportedCount(res?.inserted?.length ?? validationReport.validRows.length);
      setSkippedCount(res?.skippedCount ?? 0);
      haptics.notificationSuccess();
      setTimeout(() => {
        setView('contracts');
      }, 1500);
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadSample = () => {
    const sample = generateSampleCSV();
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vesper_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const steps = [
    { id: 'upload', title: 'Upload CSV', desc: 'Select or drop raw export' },
    { id: 'match', title: 'Match columns', desc: 'Align fields to engine schema' },
    { id: 'review', title: 'Review & import', desc: 'Validate records' }
  ];

  const stepIndex = steps.findIndex(s => s.id === currentStep);

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
    >
      <div data-tour="import-workflow" style={{ display: 'grid', gridTemplateColumns: '4fr 8fr', gap: 24, alignItems: 'start' }}>
        {/* Left: 3-Step Stepper Progress Rail (4 cols) */}
        <div>
          <div className="vesper-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <h2 className="title-section" style={{ margin: 0, color: 'var(--ink)' }}>Import workflow</h2>
              <p className="body-text" style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>
                Bulk load agreements into active radar
              </p>
            </div>

            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 24, paddingLeft: 16 }}>
              {/* Progress vertical rail */}
              <div
                style={{
                  position: 'absolute',
                  left: 27,
                  top: 12,
                  bottom: 24,
                  width: 2,
                  backgroundColor: 'var(--surface-3)'
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${(stepIndex / 2) * 100}%`,
                    backgroundColor: 'var(--lime)',
                    transition: 'height 240ms ease'
                  }}
                />
              </div>

              {steps.map((st, idx) => {
                const isActive = currentStep === st.id;
                const isPast = idx < stepIndex;

                return (
                  <div key={st.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, position: 'relative', zIndex: 1 }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        backgroundColor: isActive ? 'var(--lime)' : isPast ? 'var(--surface-4)' : 'var(--surface-2)',
                        color: isActive ? '#0A0A0B' : isPast ? 'var(--ink)' : 'var(--ink-3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                        fontWeight: 700
                      }}
                    >
                      {isPast ? <Check size={12} strokeWidth={2.5} /> : idx + 1}
                    </div>

                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: isActive ? 700 : 600, color: isActive ? 'var(--ink)' : 'var(--ink-2)' }}>
                        {st.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>{st.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ paddingTop: 8 }}>
              <button
                type="button"
                onClick={handleDownloadSample}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--ink-2)',
                  cursor: 'pointer'
                }}
              >
                <Download size={14} strokeWidth={1.5} />
                <span>Download CSV template</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Step Work Area (8 cols) */}
        <div>
          {/* STEP 1: UPLOAD */}
          {currentStep === 'upload' && (
            <div className="vesper-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h3 className="title-section" style={{ margin: 0, color: 'var(--ink)' }}>Select CSV file</h3>
                <p className="body-text" style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>
                  Drag and drop your spreadsheet or click to browse.
                </p>
              </div>

              {/* Large Rounded Drop Zone on --surface-2, no border */}
              <motion.div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  if (e.dataTransfer.files?.length) {
                    handleFile(e.dataTransfer.files[0]);
                  }
                }}
                animate={{
                  scale: isDragOver ? 1.015 : 1,
                  backgroundColor: isDragOver ? 'var(--lime-tint)' : 'var(--surface-2)'
                }}
                transition={{ duration: 0.2 }}
                style={{
                  borderRadius: 'var(--radius-card)',
                  padding: '56px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = '.csv,text/csv';
                  input.onchange = (e) => handleFile(e.target.files[0]);
                  input.click();
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    backgroundColor: 'var(--surface-3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'var(--shadow-card)',
                    marginBottom: 16
                  }}
                >
                  <Upload size={22} strokeWidth={1.5} color="var(--lime)" />
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
                  Drop contracts CSV here
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-3)', marginTop: 4 }}>
                  UTF-8 encoded standard spreadsheet exports
                </div>
              </motion.div>
            </div>
          )}

          {/* STEP 2: MATCH COLUMNS */}
          {currentStep === 'match' && (
            <div className="vesper-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 className="title-section" style={{ margin: 0, color: 'var(--ink)' }}>Match column mappings</h3>
                  <p className="body-text" style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>
                    Verify engine schema fields to your CSV headers
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep('upload')}
                  className="btn-secondary"
                  style={{ height: 32, fontSize: 12 }}
                >
                  Change file
                </button>
              </div>

              {/* Column mapping rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {CSV_FIELDS.map((f) => {
                  const currentIdx = columnMapping[f.key];
                  const sampleVal = currentIdx !== undefined && csvDataRows[0] ? csvDataRows[0][currentIdx] : '—';

                  return (
                    <div
                      key={f.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-inner)',
                        backgroundColor: 'var(--surface-2)',
                        gap: 16
                      }}
                    >
                      <div style={{ flex: 1.2 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
                          {f.label} {f.required && <span style={{ color: 'var(--critical)' }}>*</span>}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>
                          Sample: <span className="font-mono">{sampleVal}</span>
                        </div>
                      </div>

                      <div style={{ flex: 1 }}>
                        <div className="input-well" style={{ height: 36 }}>
                          <select
                            value={currentIdx !== undefined ? currentIdx : ''}
                            onChange={(e) => handleMappingChange(f.key, e.target.value)}
                            style={{ width: '100%', fontSize: 13, color: 'var(--ink)' }}
                          >
                            <option value="" style={{ backgroundColor: 'var(--surface-2)' }}>— Ignore column —</option>
                            {csvHeaders.map((header, idx) => (
                              <option key={idx} value={idx} style={{ backgroundColor: 'var(--surface-2)' }}>
                                Column {idx + 1}: {header}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <motion.button
                  type="button"
                  onClick={() => setCurrentStep('review')}
                  className="btn-primary-lime"
                  whileTap={{ scale: 0.96 }}
                  transition={spring.snappy}
                >
                  <span>Review Records</span>
                  <ArrowRight size={15} strokeWidth={2} />
                </motion.button>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW & IMPORT */}
          {currentStep === 'review' && (
            <div className="vesper-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h3 className="title-section" style={{ margin: 0, color: 'var(--ink)' }}>Review validation report</h3>
                <p className="body-text" style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>
                  Records checked against required fields, date formats, and currencies
                </p>
              </div>

              {validationReport && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                    <div style={{ backgroundColor: 'var(--safe-bg)', borderRadius: 'var(--radius-inner)', padding: '16px' }}>
                      <div className="label-caps" style={{ color: 'var(--safe)' }}>VALID ROWS</div>
                      <div className="font-mono" style={{ fontSize: 28, fontWeight: 800, color: 'var(--safe)', marginTop: 4 }}>
                        {validationReport.validRows.length}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--safe)', opacity: 0.85, marginTop: 2 }}>
                        Ready for immediate engine calculation
                      </div>
                    </div>

                    <div style={{ backgroundColor: validationReport.errors.length > 0 ? 'var(--critical-bg)' : 'var(--surface-2)', borderRadius: 'var(--radius-inner)', padding: '16px' }}>
                      <div className="label-caps" style={{ color: validationReport.errors.length > 0 ? 'var(--critical)' : 'var(--ink-3)' }}>
                        REJECTED ROWS
                      </div>
                      <div className="font-mono" style={{ fontSize: 28, fontWeight: 800, color: validationReport.errors.length > 0 ? 'var(--critical)' : 'var(--ink-3)', marginTop: 4 }}>
                        {validationReport.errors.length}
                      </div>
                      <div style={{ fontSize: 12, color: validationReport.errors.length > 0 ? 'var(--critical)' : 'var(--ink-3)', opacity: 0.85, marginTop: 2 }}>
                        Missing mandatory fields or unparseable dates
                      </div>
                    </div>
                  </div>

                  {/* Errors display if any */}
                  {validationReport.errors.length > 0 && (
                    <div style={{ backgroundColor: 'var(--surface-2)', borderRadius: 'var(--radius-inner)', padding: '16px', maxHeight: 200, overflowY: 'auto' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--critical)', marginBottom: 8 }}>
                        Validation Error Log:
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                        {validationReport.errors.slice(0, 10).map((err, idx) => (
                          <div key={idx} className="font-mono">
                            Row {err.row}: {err.message}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Duplicate vendors warning banner if any */}
                  {duplicateMatches.length > 0 && (
                    <div
                      style={{
                        backgroundColor: 'rgba(217, 119, 6, 0.1)',
                        border: '1px solid rgba(217, 119, 6, 0.25)',
                        borderRadius: 'var(--radius-inner)',
                        padding: '14px 16px',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10
                      }}
                    >
                      <AlertTriangle size={18} style={{ color: '#D97706', flexShrink: 0, marginTop: 1 }} />
                      <div style={{ fontSize: 12.5, color: '#B45309', lineHeight: 1.4 }}>
                        <strong>Duplicate Vendor Notice:</strong> {duplicateMatches.length} {duplicateMatches.length === 1 ? 'row matches' : 'rows match'} vendors already in your contracts registry (e.g. <em>{duplicateMatches[0].vendor_name}</em>). Importing will add additional commitments under these vendors.
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                    <button
                      type="button"
                      onClick={() => setCurrentStep('match')}
                      className="btn-secondary"
                    >
                      Back to mapping
                    </button>

                    <motion.button
                      type="button"
                      onClick={handleConfirmImport}
                      className="btn-primary-lime"
                      whileTap={{ scale: 0.96 }}
                      transition={spring.snappy}
                      disabled={validationReport.validRows.length === 0 || isImporting}
                    >
                      <span>{isImporting ? 'Importing...' : `Import ${validationReport.validRows.length} valid rows`}</span>
                    </motion.button>
                  </div>

                  {importedCount !== null && (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        color: '#065F46',
                        fontSize: 13,
                        fontWeight: 600
                      }}
                    >
                      Imported {importedCount} contract{importedCount === 1 ? '' : 's'}
                      {skippedCount > 0 ? ` · Skipped ${skippedCount} exact duplicate${skippedCount === 1 ? '' : 's'}` : ''}. Redirecting to Contracts...
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
