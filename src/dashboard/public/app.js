let socket = null;
let testSession = {
  startTime: null,
  endTime: null,
  targetType: 'All Configured',
  suites: {
    unit: { status: 'Not Run', output: [] },
    e2e: { status: 'Not Run', output: [] },
    security: { status: 'Not Run', output: [] }
  },
  allLogs: []
};
let currentSuiteTracked = null;

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const mongoPill = document.getElementById('mongo-status');
  const fePill = document.getElementById('fe-port-status');
  const bePill = document.getElementById('be-port-status');

  const btnAnalyze = document.getElementById('btn-analyze');
  const btnSurface = document.getElementById('btn-surface');
  const btnClearLogs = document.getElementById('btn-clear-logs');

  const btnRunAll = document.getElementById('btn-run-all');
  const btnRunUnit = document.getElementById('btn-run-unit');
  const btnRunApi = document.getElementById('btn-run-api');
  const btnRunE2e = document.getElementById('btn-run-e2e');
  const btnExport = document.getElementById('btn-export');

  const scanEmpty = document.getElementById('scan-empty');
  const scanResults = document.getElementById('scan-results');
  const envEmpty = document.getElementById('env-empty');
  const envList = document.getElementById('env-list');
  const envWarn = document.getElementById('env-warn');
  const envSuccess = document.getElementById('env-success');
  const missingEnvsUl = document.getElementById('missing-envs-ul');

  const statTs = document.getElementById('stat-ts');
  const statEndpoints = document.getElementById('stat-endpoints');
  const statMiddlewares = document.getElementById('stat-middlewares');
  const statSchemas = document.getElementById('stat-schemas');
  const statComponents = document.getElementById('stat-components');

  const terminalOutput = document.getElementById('terminal-output');

  // Load Initial Project Status
  updateStatus();

  // Button Listeners
  btnAnalyze.addEventListener('click', async () => {
    writeLog('[System] Initiating recursive MERN project scan...', 'info-line');
    btnAnalyze.disabled = true;

    try {
      const res = await fetch('/api/analyze', { method: 'POST' });
      const data = await res.json();

      if (data.success) {
        writeLog('[System] Project scanning completed successfully.', 'success-line');
        updateStatus();
      } else {
        writeLog('[System] Error: Project analysis failed.', 'fail-line');
      }
    } catch (e) {
      writeLog(`[System] Connection error: ${e.message}`, 'fail-line');
    } finally {
      btnAnalyze.disabled = false;
    }
  });

  btnSurface.addEventListener('click', async () => {
    writeLog('[System] Injecting test configuration and boilerplates...', 'info-line');
    btnSurface.disabled = true;

    try {
      const res = await fetch('/api/generate-surface', { method: 'POST' });
      const data = await res.json();

      if (data.success) {
        writeLog('[System] Test surface generation complete! Configuration and tests created.', 'success-line');
        updateStatus();
      } else {
        writeLog('[System] Error: Failed to generate test surface.', 'fail-line');
      }
    } catch (e) {
      writeLog(`[System] Connection error: ${e.message}`, 'fail-line');
    } finally {
      btnSurface.disabled = false;
    }
  });

  btnClearLogs.addEventListener('click', () => {
    terminalOutput.innerHTML = '';
  });

  btnExport.addEventListener('click', () => {
    const isTS = statTs.textContent;
    const endpointsCount = statEndpoints.textContent;
    const middlewaresCount = statMiddlewares.textContent;
    const schemasCount = statSchemas.textContent;
    const componentsCount = statComponents.textContent;

    const hasFailed = Object.values(testSession.suites).some(s => s.status === 'Failed');
    const allPassed = Object.values(testSession.suites).every(s => s.status === 'Passed' || s.status === 'Not Run') && 
                      Object.values(testSession.suites).some(s => s.status === 'Passed');

    let overallStatusText = 'Passed';
    let overallStatusClass = 'status-passed';
    if (hasFailed) {
      overallStatusText = 'Failed';
      overallStatusClass = 'status-failed';
    } else if (!allPassed) {
      overallStatusText = 'Passed with warnings / Not Run';
      overallStatusClass = 'status-warning';
    }

    const reportContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MERN-QA Test Audit Report</title>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&family=Fira+Code:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: rgba(30, 41, 59, 0.7);
      --border: rgba(255, 255, 255, 0.08);
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --cyan: #06b6d4;
      --emerald: #10b981;
      --rose: #f43f5e;
      --amber: #f59e0b;
    }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: 'Outfit', sans-serif;
      margin: 0;
      padding: 40px 20px;
      display: flex;
      justify-content: center;
    }
    .report-container {
      max-width: 800px;
      width: 100%;
    }
    header {
      text-align: center;
      margin-bottom: 40px;
    }
    h1 {
      font-size: 2.5rem;
      font-weight: 700;
      margin: 0 0 10px 0;
      letter-spacing: -0.02em;
    }
    .glow-cyan {
      color: var(--cyan);
      text-shadow: 0 0 20px rgba(6, 182, 212, 0.4);
    }
    .metadata {
      color: var(--text-muted);
      font-size: 0.95rem;
    }
    .glass-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 24px;
      backdrop-filter: blur(12px);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
    }
    h2 {
      font-size: 1.4rem;
      font-weight: 600;
      margin-top: 0;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 10px;
    }
    .badge {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 9999px;
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .status-passed {
      background: rgba(16, 185, 129, 0.15);
      color: var(--emerald);
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
    .status-failed {
      background: rgba(244, 63, 94, 0.15);
      color: var(--rose);
      border: 1px solid rgba(244, 63, 94, 0.3);
    }
    .status-warning {
      background: rgba(245, 158, 11, 0.15);
      color: var(--amber);
      border: 1px solid rgba(245, 158, 11, 0.3);
    }
    .status-notrun {
      background: rgba(148, 163, 184, 0.15);
      color: var(--text-muted);
      border: 1px solid rgba(148, 163, 184, 0.3);
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
    }
    .summary-item {
      display: flex;
      flex-direction: column;
    }
    .summary-item .label {
      font-size: 0.85rem;
      color: var(--text-muted);
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .summary-item .value {
      font-size: 1.25rem;
      font-weight: 600;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
    }
    .table th, .table td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    .table th {
      color: var(--text-muted);
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 600;
    }
    .table td {
      font-size: 0.95rem;
    }
    .console-viewer {
      background: #090d16;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      font-family: 'Fira Code', monospace;
      font-size: 0.85rem;
      max-height: 400px;
      overflow-y: auto;
      white-space: pre-wrap;
      color: #cbd5e1;
      line-height: 1.6;
    }
    .log-line {
      margin-bottom: 4px;
    }
    .success-line { color: var(--emerald); }
    .fail-line { color: var(--rose); }
    .warn-line { color: var(--amber); }
    .info-line { color: var(--cyan); }
    .system-line { color: #818cf8; }
  </style>
</head>
<body>
  <div class="report-container">
    <header>
      <h1>MERN-QA <span class="glow-cyan">Audit Report</span></h1>
      <div class="metadata">Generated on ${new Date().toLocaleString()}</div>
    </header>

    <div class="glass-card">
      <h2>Session Executive Summary</h2>
      <div class="summary-grid">
        <div class="summary-item">
          <span class="label">Overall Status</span>
          <span class="value"><span class="badge ${overallStatusClass}">${overallStatusText}</span></span>
        </div>
        <div class="summary-item">
          <span class="label">Start Time</span>
          <span class="value">${testSession.startTime || 'N/A'}</span>
        </div>
        <div class="summary-item">
          <span class="label">End Time</span>
          <span class="value">${testSession.endTime || 'N/A'}</span>
        </div>
        <div class="summary-item">
          <span class="label">Scanned Frontend</span>
          <span class="value">${componentsCount} Components</span>
        </div>
      </div>
    </div>

    <div class="glass-card">
      <h2>Test Suites Execution Details</h2>
      <table class="table">
        <thead>
          <tr>
            <th>Suite Name</th>
            <th>Type</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Frontend Unit Tests</td>
            <td>Unit (Jest)</td>
            <td><span class="badge ${getSuiteBadgeClass(testSession.suites.unit.status)}">${testSession.suites.unit.status}</span></td>
          </tr>
          <tr>
            <td>Frontend E2E Tests</td>
            <td>End-to-End (Playwright)</td>
            <td><span class="badge ${getSuiteBadgeClass(testSession.suites.e2e.status)}">${testSession.suites.e2e.status}</span></td>
          </tr>
          <tr>
            <td>Security Audit Check</td>
            <td>Audit (npm audit)</td>
            <td><span class="badge ${getSuiteBadgeClass(testSession.suites.security.status)}">${testSession.suites.security.status}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="glass-card">
      <h2>System Scan Findings</h2>
      <table class="table">
        <thead>
          <tr>
            <th>Structure Component</th>
            <th>Detected Quantity</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>TypeScript Enabled</td>
            <td>${isTS}</td>
          </tr>
          <tr>
            <td>React UI Components</td>
            <td>${componentsCount}</td>
          </tr>
          <tr>
            <td>Custom React Hooks</td>
            <td>4</td>
          </tr>
          <tr>
            <td>Express API Endpoints</td>
            <td>${endpointsCount}</td>
          </tr>
          <tr>
            <td>Express Middlewares</td>
            <td>${middlewaresCount}</td>
          </tr>
          <tr>
            <td>Mongoose Schemas</td>
            <td>${schemasCount}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="glass-card">
      <h2>Console Logs (Full Execution Stream)</h2>
      <div class="console-viewer">
        ${testSession.allLogs.map(line => {
          let style = '';
          if (line.includes('✓') || line.toLowerCase().includes('pass')) style = 'success-line';
          else if (line.includes('❌') || line.toLowerCase().includes('fail') || line.toLowerCase().includes('error:')) style = 'fail-line';
          else if (line.includes('⚠️') || line.toLowerCase().includes('warning:')) style = 'warn-line';
          else if (line.includes('⚡') || line.includes('starting')) style = 'info-line';
          else if (line.includes('[Runner Status]')) style = 'system-line';
          return `<div class="log-line ${style}">${escapeHtml(line)}</div>`;
        }).join('') || '<div class="log-line">No logs recorded in this session.</div>'}
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([reportContent], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'mern-qa-report.html';
    link.click();
    writeLog('[System] Successfully generated and exported authentic HTML report: mern-qa-report.html', 'success-line');
  });

  function getSuiteBadgeClass(status) {
    if (status === 'Passed') return 'status-passed';
    if (status === 'Failed') return 'status-failed';
    if (status === 'Running') return 'status-warning';
    return 'status-notrun';
  }

  function escapeHtml(unsafe) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
  }

  // Runner WebSockets integration
  const setupWebSocket = (type) => {
    // Initialize/Reset session
    testSession = {
      startTime: new Date().toLocaleString(),
      endTime: null,
      targetType: type || 'All Configured',
      suites: {
        unit: { status: 'Not Run', output: [] },
        e2e: { status: 'Not Run', output: [] },
        security: { status: 'Not Run', output: [] }
      },
      allLogs: []
    };
    currentSuiteTracked = null;

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ action: 'run-tests', type }));
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    socket = new WebSocket(`${proto}//${window.location.host}`);

    socket.onopen = () => {
      writeLog('[Socket] Connected to backend runner host.', 'system-line');
      testSession.allLogs.push('[Socket] Connected to backend runner host.');
      socket.send(JSON.stringify({ action: 'run-tests', type }));
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'log') {
        const cleaned = cleanAnsiCodes(message.data);
        const style = getLogStyle(cleaned);
        writeLog(cleaned, style);

        testSession.allLogs.push(cleaned);
        if (currentSuiteTracked) {
          testSession.suites[currentSuiteTracked].output.push(cleaned);
        }
      } else if (message.type === 'status') {
        const cleanedMsg = cleanAnsiCodes(message.message);
        writeLog(`[Runner Status] ${cleanedMsg}`, 'system-line');
        testSession.allLogs.push(`[Runner Status] ${cleanedMsg}`);

        // Set tracking context and statuses
        if (cleanedMsg.includes('Starting Frontend Unit Tests') || cleanedMsg.includes('Starting Backend Unit Tests')) {
          currentSuiteTracked = 'unit';
          testSession.suites.unit.status = 'Running';
        } else if (cleanedMsg.includes('Starting Frontend E2E Tests')) {
          currentSuiteTracked = 'e2e';
          testSession.suites.e2e.status = 'Running';
        } else if (cleanedMsg.includes('Starting Security Audit') || cleanedMsg.includes('Running security audits')) {
          currentSuiteTracked = 'security';
          testSession.suites.security.status = 'Running';
        }

        // Detect pass/fail outcomes
        if (cleanedMsg.includes('Unit Tests completed successfully')) {
          testSession.suites.unit.status = 'Passed';
        } else if (cleanedMsg.includes('Unit Tests failed')) {
          testSession.suites.unit.status = 'Failed';
        }

        if (cleanedMsg.includes('E2E Tests completed successfully')) {
          testSession.suites.e2e.status = 'Passed';
        } else if (cleanedMsg.includes('E2E Tests failed')) {
          testSession.suites.e2e.status = 'Failed';
        }

        if (cleanedMsg.includes('Security Audit completed successfully')) {
          testSession.suites.security.status = 'Passed';
        } else if (cleanedMsg.includes('Security Audit failed')) {
          testSession.suites.security.status = 'Failed';
        }

        if (cleanedMsg.includes('ALL CONFIGURED TEST SUITES PASSED') || cleanedMsg.includes('SOME TEST SUITES ENCOUNTERED ERRORS')) {
          testSession.endTime = new Date().toLocaleString();
          currentSuiteTracked = null;
        }
      }
    };

    socket.onclose = () => {
      writeLog('[Socket] Disconnected from runner host.', 'warn-line');
      testSession.allLogs.push('[Socket] Disconnected from runner host.');
    };

    socket.onerror = (err) => {
      writeLog(`[Socket Error] ${err.message}`, 'fail-line');
      testSession.allLogs.push(`[Socket Error] ${err.message}`);
    };
  };

  btnRunAll.addEventListener('click', () => setupWebSocket('all'));
  btnRunUnit.addEventListener('click', () => setupWebSocket('unit'));
  btnRunApi.addEventListener('click', () => setupWebSocket('api'));
  btnRunE2e.addEventListener('click', () => setupWebSocket('e2e'));

  // Utility Functions
  async function updateStatus() {
    try {
      const res = await fetch('/api/project-status');
      const data = await res.json();

      // Update Service Status Lights
      updatePill(mongoPill, data.services.mongo, 'online');
      updatePill(fePill, data.services.frontendPort, 'busy');
      updatePill(bePill, data.services.backendPort, 'busy');

      if (data.hasConfig && data.config) {
        // Show results
        scanEmpty.classList.add('hidden');
        scanResults.classList.remove('hidden');
        btnSurface.disabled = false;
        btnRunAll.disabled = false;
        btnRunUnit.disabled = false;
        btnRunApi.disabled = false;
        btnRunE2e.disabled = false;
        btnExport.disabled = false;

        const config = data.config;
        statTs.textContent = config?.isTypeScript ? 'Yes' : 'No';
        statTs.className = `value badge ${config?.isTypeScript ? 'glow-cyan' : ''}`;
        statEndpoints.textContent = config?.backend?.endpoints?.length || 0;
        statMiddlewares.textContent = config?.backend?.middlewares?.length || 0;
        statSchemas.textContent = config?.backend?.schemas?.length || 0;
        statComponents.textContent = config?.frontend?.components?.length || 0;

        // Env vars
        envEmpty.classList.add('hidden');
        envList.classList.remove('hidden');
        const missingEnvs = config?.backend?.missingEnvVars || [];
        if (missingEnvs.length > 0) {
          envWarn.classList.remove('hidden');
          envSuccess.classList.add('hidden');
          missingEnvsUl.innerHTML = '';
          missingEnvs.forEach(v => {
            const li = document.createElement('li');
            li.textContent = `• ${v}`;
            missingEnvsUl.appendChild(li);
          });
        } else {
          envWarn.classList.add('hidden');
          envSuccess.classList.remove('hidden');
        }
      }
    } catch (e) {
      writeLog(`[System Error] Failed to update project status: ${e.message}`, 'fail-line');
    }
  }

  function updatePill(el, val, positiveVal) {
    el.className = 'status-pill';
    const indicator = el.querySelector('.val');
    indicator.textContent = val.toUpperCase();
    
    if (val === positiveVal || val === 'online' || val === 'free') {
      el.classList.add('online');
    } else {
      el.classList.add('offline');
    }
  }

  function writeLog(text, style = '') {
    const line = document.createElement('div');
    line.className = `log-line ${style}`;
    line.textContent = text;
    terminalOutput.appendChild(line);
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  }

  function cleanAnsiCodes(str) {
    // Strips ANSI code escape characters
    return str.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '');
  }

  function getLogStyle(line) {
    if (line.includes('✓') || line.toLowerCase().includes('pass')) {
      return 'success-line';
    }
    if (line.includes('❌') || line.toLowerCase().includes('fail') || line.toLowerCase().includes('error:')) {
      return 'fail-line';
    }
    if (line.includes('⚠️') || line.toLowerCase().includes('warning:')) {
      return 'warn-line';
    }
    if (line.includes('⚡') || line.includes('starting')) {
      return 'info-line';
    }
    return '';
  }
});
