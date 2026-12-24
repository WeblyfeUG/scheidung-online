/* Erzeugt tools/gtm/container.json für „Tag Manager → Verwaltung → Container importieren“.
   Aufruf: node tools/gtm/build.js
   IDs und Labels kommen aus tracking.js, damit beide nicht auseinanderlaufen. */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../tracking.js'), 'utf8');
const lies = (re) => src.match(re)[1];
const GA4 = lies(/ga4: '([^']+)'/), ADS = lies(/ads: 'AW-(\d+)'/);
const label = (k) => lies(new RegExp('\\b' + k + ": '([^']+)'"));
const PARAMS = lies(/var PARAMS = \[([^\]]+)\]/).match(/\w+/g);

const T = (key, value) => ({ type: 'TEMPLATE', key, value });
const B = (key, v) => ({ type: 'BOOLEAN', key, value: String(v) });
const base = { accountId: '0', containerId: '0' };
const INIT = '2147479573', ALLE = '2147479553';
let vid = 0, tid = 100, gid = 200;

const variable = [
  ...PARAMS.concat('so_referrer').map((n) => ({ ...base, variableId: String(++vid), name: 'DLV - ' + n, type: 'v', parameter: [{ type: 'INTEGER', key: 'dataLayerVersion', value: '2' }, B('setDefaultValue', false), T('name', n)] })),
  { ...base, variableId: String(++vid), name: 'JS - Ereignisname', type: 'jsm', parameter: [T('javascript', "function(){return String({{Event}}).replace(/^so\\./,'');}")] }
];
const cond = (type, a, b) => ({ type, parameter: [T('arg0', a), T('arg1', b)] });
const trigger = [];
const trig = (name, evt, filter) => { const id = String(++tid); trigger.push({ ...base, triggerId: id, name, type: 'CUSTOM_EVENT', customEventFilter: [evt], ...(filter ? { filter } : {}) }); return id; };
const alle = trig('CE - Alle Website-Ereignisse', cond('MATCH_REGEX', '{{_event}}', '^so\\.'));
const lead = (f) => trig('CE - Lead ' + f, cond('EQUALS', '{{_event}}', 'so.generate_lead'), [cond('EQUALS', '{{DLV - formular}}', f)]);
const tel = trig('CE - Klick auf Telefonnummer', cond('EQUALS', '{{_event}}', 'so.phone_click'));

const tabelle = (key, zeilen) => ({ type: 'LIST', key, list: zeilen.map(([p, v]) => ({ type: 'MAP', map: [T('parameter', p), T('parameterValue', v)] })) });
const tag = [];
const neu = (name, type, parameter, firingTriggerId, extra) => tag.push({ ...base, tagId: String(++gid), name, type, parameter, firingTriggerId, tagFiringOption: 'ONCE_PER_EVENT', monitoringMetadata: { type: 'MAP' }, consentSettings: { consentStatus: 'NOT_SET' }, ...extra });
neu('Google-Tag - GA4', 'googtag', [T('tagId', GA4), tabelle('configSettingsTable', [['page_referrer', '{{DLV - so_referrer}}']])], [INIT]);
neu('Google-Tag - Google Ads', 'googtag', [T('tagId', 'AW-' + ADS)], [INIT]);
neu('Conversion-Verknüpfung', 'gclidw', [B('enableCrossDomain', false), B('enableUrlPassthrough', false), B('enableCookieOverrides', false)], [ALLE]);
neu('GA4 - Alle Website-Ereignisse', 'gaawe', [B('sendEcommerceData', false), T('eventName', '{{JS - Ereignisname}}'), T('measurementIdOverride', GA4), tabelle('eventSettingsTable', PARAMS.map((p) => [p, `{{DLV - ${p}}}`]))], [alle]);
const conv = (name, lbl, trg, order) => neu('Ads-Conversion - ' + name, 'awct', [
  B('enableNewCustomerReporting', false), B('enableConversionLinker', true), B('enableProductReporting', false), B('enableEnhancedConversion', false), B('enableShippingData', false), B('rdp', false),
  T('conversionCookiePrefix', '_gcl'), T('conversionId', ADS), T('conversionLabel', lbl), ...(order ? [T('orderId', '{{DLV - lead_id}}')] : [])], [trg]);
conv('Online-Antrag abgeschickt', label('antrag'), lead('antrag'), true);
conv('Kostenübersicht angefragt', label('kostenrahmen'), lead('kostenrahmen'), true);
conv('Nachricht/Rückruf', label('nachricht'), lead('nachricht'), true);
conv('Checkliste angefordert', label('checkliste_pdf'), lead('checkliste_pdf'), true);
conv('Telefon-Klick auf Website', label('anruf'), tel, false);

const out = { exportFormatVersion: 2, exportTime: '2026-12-24 21:00:00', containerVersion: {
  path: 'accounts/0/containers/0/versions/0', ...base, containerVersionId: '0',
  container: { path: 'accounts/0/containers/0', ...base, name: 'scheidung-online-direkt.de', publicId: 'GTM-XXXXXXX', usageContext: ['WEB'] },
  builtInVariable: [['PAGE_URL', 'Page URL'], ['PAGE_PATH', 'Page Path'], ['REFERRER', 'Referrer'], ['EVENT', 'Event']].map(([type, name]) => ({ ...base, type, name })),
  variable, trigger, tag } };
fs.writeFileSync(path.join(__dirname, 'container.json'), JSON.stringify(out, null, 2) + '\n');
console.log(tag.length + ' Tags, ' + trigger.length + ' Trigger, ' + variable.length + ' Variablen');
