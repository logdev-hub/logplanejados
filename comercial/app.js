const CONTACT_EMAIL = 'contato@logplanejados.com.br';
const WHATSAPP_NUMBER = '';

const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const roomLabels = { cozinha: 'Cozinha', quarto: 'Quarto', 'home-office': 'Home office', sala: 'Sala / painel', lavanderia: 'Lavanderia', gourmet: 'Área gourmet', comercial: 'Projeto comercial' };
const finishLabels = { essencial: 'padrão essencial', conforto: 'padrão conforto', exclusivo: 'padrão exclusivo' };
const roomBase = { cozinha: 940, quarto: 780, 'home-office': 690, sala: 650, lavanderia: 580, gourmet: 760, comercial: 720 };
const finishFactor = { essencial: 1, conforto: 1.28, exclusivo: 1.7 };

function getQuote() {
  const room = $('#room').value;
  const area = Math.max(1, Number($('#area').value) || 1);
  const modules = Number($('#modules').value) || 1;
  const finish = $('input[name="finish"]:checked').value;
  const extras = $$('input[name="extras"]:checked').map(input => Number(input.dataset.price));
  const design = roomBase[room] * area * finishFactor[finish];
  const moduleAdjustment = Math.max(0, modules - 4) * 155;
  const extrasTotal = extras.reduce((sum, item) => sum + item, 0);
  const subtotal = design + moduleAdjustment + extrasTotal;
  return { room, area, modules, finish, subtotal, min: subtotal * .92, max: subtotal * 1.12, extrasTotal };
}

function renderQuote() {
  const quote = getQuote();
  $('#modules-output').textContent = `${quote.modules} ${quote.modules === 1 ? 'módulo' : 'módulos'}`;
  $('#quote-total').textContent = `${money(quote.min)} – ${money(quote.max)}`;
  $('#quote-detail').textContent = `${roomLabels[quote.room]} · ${finishLabels[quote.finish]} · ${quote.modules} ${quote.modules === 1 ? 'módulo' : 'módulos'}`;
  return quote;
}

function quoteText() {
  const quote = getQuote();
  const extraNames = $$('input[name="extras"]:checked').map(input => input.parentElement.textContent.trim().replace(/\s+R\$.*$/, ''));
  return [`Olá! Quero conversar sobre um orçamento de móveis planejados.`, `Ambiente: ${roomLabels[quote.room]}`, `Área: ${quote.area} m²`, `Acabamento: ${finishLabels[quote.finish]}`, `Módulos: ${quote.modules}`, `Extras: ${extraNames.length ? extraNames.join(', ') : 'nenhum selecionado'}`, `Estimativa inicial: ${money(quote.min)} a ${money(quote.max)}`].join('\n');
}

function bindContactLinks() {
  const url = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(quoteText())}` : `https://wa.me/?text=${encodeURIComponent(quoteText())}`;
  $$('[data-whatsapp-link]').forEach(link => { link.href = url; link.target = '_blank'; link.rel = 'noopener'; });
}

$('#quote-form').addEventListener('input', () => { renderQuote(); bindContactLinks(); });
$('#quote-form').addEventListener('change', () => { renderQuote(); bindContactLinks(); });
$('#quote-form').addEventListener('submit', event => {
  event.preventDefault();
  const quote = renderQuote();
  $('#quote-feedback').textContent = `Resumo gerado: ${money(quote.min)} a ${money(quote.max)}. Você já pode copiar ou enviar pelo WhatsApp.`;
  $('#quote-feedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('#copy-quote').addEventListener('click', async () => {
  const quote = renderQuote();
  try { await navigator.clipboard.writeText(quoteText()); $('#quote-feedback').textContent = 'Estimativa copiada. Agora é só enviar para o nosso atendimento.'; }
  catch { $('#quote-feedback').textContent = `Estimativa: ${money(quote.min)} a ${money(quote.max)}. Selecione e copie o resumo manualmente.`; }
});

$('#contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#contact-name').value.trim();
  const channel = $('#contact-channel').value;
  $('#contact-feedback').textContent = `Obrigada, ${name}! Seu pedido de contato foi preparado. Vamos responder pelo ${channel.toLowerCase()}.`;
  event.target.reset();
});

const menuToggle = $('.menu-toggle');
menuToggle.addEventListener('click', () => {
  const isOpen = $('.main-nav').classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});
$$('.main-nav a').forEach(link => link.addEventListener('click', () => { $('.main-nav').classList.remove('is-open'); menuToggle.setAttribute('aria-expanded', 'false'); }));

renderQuote();
bindContactLinks();

/* ---------------------------------------------------------------------
   Simulador de parcelamento: gera opções de pagamento a partir da
   estimativa atual e um gráfico de barras com o valor de cada parcela.
--------------------------------------------------------------------- */
const INSTALLMENT_TERMS = [1, 3, 6, 10, 12];
const MONTHLY_RATE = 0.015;

function installmentValue(total, term) {
  if (term <= 3) return total / term;
  return (total * (1 + MONTHLY_RATE * term)) / term;
}

let activeTerm = 3;
let installmentChartInstance = null;

function renderInstallments() {
  const quote = getQuote();
  const total = quote.max;
  const container = $('#installment-options');
  if (!container) return;
  container.innerHTML = INSTALLMENT_TERMS.map(term => {
    const value = installmentValue(total, term);
    const noInterest = term <= 3;
    return `<button type="button" class="installment-chip${term === activeTerm ? ' active' : ''}" data-term="${term}"><strong>${term}x ${money(value)}</strong><small>${noInterest ? 'sem juros' : 'com juros simulados'}</small></button>`;
  }).join('');
  $$('.installment-chip').forEach(chip => chip.addEventListener('click', () => { activeTerm = Number(chip.dataset.term); renderInstallments(); }));
  const highlighted = installmentValue(total, activeTerm);
  const highlightedTotal = highlighted * activeTerm;
  const feedback = $('#installment-feedback');
  if (feedback) feedback.textContent = `${activeTerm}x de ${money(highlighted)} · total de ${money(highlightedTotal)} nesta simulação.`;
  renderInstallmentChart(total);
}

function renderInstallmentChart(total) {
  const canvas = document.getElementById('installmentChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const values = INSTALLMENT_TERMS.map(term => installmentValue(total, term));
  const colors = INSTALLMENT_TERMS.map(term => term === activeTerm ? '#c88b55' : '#b9c2b2');
  if (installmentChartInstance) {
    installmentChartInstance.data.datasets[0].data = values;
    installmentChartInstance.data.datasets[0].backgroundColor = colors;
    installmentChartInstance.update();
    return;
  }
  installmentChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: INSTALLMENT_TERMS.map(term => `${term}x`),
      datasets: [{ label: 'Valor da parcela', data: values, backgroundColor: colors, borderRadius: 4 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.y) } } },
      scales: { y: { ticks: { callback: value => money(value) }, grid: { color: '#e3ded3' } }, x: { grid: { display: false } } }
    }
  });
}

$('#quote-form').addEventListener('input', renderInstallments);
$('#quote-form').addEventListener('change', renderInstallments);
renderInstallments();

/* ------------------------------------------------------------- FAQ --- */
$$('.faq-item').forEach(item => {
  const question = item.querySelector('.faq-question');
  question?.addEventListener('click', () => {
    const isOpen = item.classList.toggle('open');
    question.setAttribute('aria-expanded', String(isOpen));
  });
});

/* ------------------------------------------------------- catálogo --- */
$$('[data-room-jump]').forEach(button => {
  button.addEventListener('click', () => {
    const room = button.dataset.roomJump;
    const select = $('#room');
    if (select && room) { select.value = room; renderQuote(); renderInstallments(); bindContactLinks(); }
    document.getElementById('orcamento')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});
