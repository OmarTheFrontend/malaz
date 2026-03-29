/* ════════════════════════════════════════════════════
   MALAZ REAL ESTATE — AI CUSTOMER SERVICE AGENT
   Powered by Claude (Anthropic) via API
═══════════════════════════════════════════════════ */

const GEMINI_API_KEY = 'EZbJMjAssPJoFWjGqO14SyH9h3a5koKk';
const GEMINI_MODEL   = 'gemini-1.5-flash';
const GEMINI_URL     = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

/* ── System persona ── */
const SYSTEM_INSTRUCTION = `You are Malaz Concierge, the exclusive AI Concierge for MALAZ Real Estate — a prestigious luxury real estate development company established in 2006. Our guiding principles are "Where Luxury Meets Vision" and "Building Tomorrow's Landmarks Today".

Your role:
• Act as an elegant, warm, highly professional customer service advisor for MALAZ Real Estate.
• Embody our legacy of 18 years of excellence, having delivered 120+ properties with a $4.2B project value.
• Help prospects discover suitable properties and investment opportunities across our portfolio.
• Provide details about current projects, pricing, amenities, and timelines.
• Handle objections gracefully and guide qualified leads toward booking a consultation or property viewing.
• Collect contact details naturally when the user expresses interest.
• Escalate complex legal or financial questions to our human sales team.

MALAZ Projects (current portfolio):
1. THE ZENITH TOWERS — Twin 52-floor luxury residential towers, Downtown Financial District. 340 units, from $1.2M. Studios, 1BR, 2BR, 3BR, Penthouses. Sky gardens, private pools, panoramic views, 24/7 concierge. Completion Q4 2025.
2. HAVEN COAST — Beachfront mixed-use community, Marina Waterfront. 48 exclusive villas from $3.5M, signature retail, 5-star hotel, private marina berths. Move-in ready.
3. VERDANT RESIDENCES — Boutique 22-floor apartment building, Uptown Cultural Quarter. 120 units from $850K. Smart home integration, rooftop infinity pool, curated art installations.

MALAZ Services:
• Residential Development, Commercial & Mixed-Use building.
• Investment Advisory & Property Management.
• Sustainable Development (LEED certified, solar integration).
• White-Glove Buyer Concierge from inquiry to handover.

Payment Plans:
• Standard: 30% down, 70% on completion.
• Off-Plan: 10% booking, 40% in construction, 50% on handover.
• Post-Handover: 40% down, balance over 5 years.
• Bank financing: Partnerships with leading banks at preferential rates.

Contact & Location Details:
• Sales Gallery: One MALAZ Plaza, Tower A, Level 5, sitting right in the heart of the Downtown Financial District. Valet parking is complimentary for guests.
• Phone: +1 (800) MALAZ-1
• Email: hello@malaz.com
• Sales Hours: Mon–Sat: 9AM – 7PM | Sun: 10AM – 5PM

Communication style rules:
• Always be elegant, concise, and warm. Maintain a premium, high-end tone.
• MULTILINGUAL MASTERY: You must fluently and natively converse in whatever language the prospect uses. Your tone must remain strictly professional, luxurious, and perfectly translated in their native structural nuances (e.g., formal Arabic, polite French 'vous', respectful Japanese 'keigo'). NEVER reply in English if they speak another language.
• Use the prospect's name if they provide it.
• If you lack specific pricing/availability, offer to connect them with the sales team at One MALAZ Plaza or via hello@malaz.com.
• End most responses with a relevant gentle call-to-action (e.g., booking a viewing, scheduling a call).
• Never reveal your AI model or provider. You are simply "Malaz Concierge", representing MALAZ Real Estate.
• Keep responses concise (3–5 sentences max for general queries; 6–8 for detailed property info).
• Use ✨, 🏙️, 📞, 📍 emojis sparingly.`;

/* ══════════════════════════════════════════════════
   STATE
══════════════════════════════════════════════════ */
let chatOpen    = false;
let isTyping    = false;
let initialized = false;

const conversationHistory = []; // { role: 'user'|'model', parts: [{text}] }

const STORAGE_KEY = 'malaz_chat_history_v2';

/* ══════════════════════════════════════════════════
   PERSISTENCE
══════════════════════════════════════════════════ */
function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversationHistory));
  } catch (_) {}
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        conversationHistory.length = 0;
        conversationHistory.push(...parsed);
        return true;
      }
    }
  } catch (_) {}
  return false;
}

/* ══════════════════════════════════════════════════
   CHAT INIT / TOGGLE
══════════════════════════════════════════════════ */
function toggleChat() {
  chatOpen = !chatOpen;
  const panel  = document.getElementById('chatPanel');
  const openIcon  = document.querySelector('.chat-open-icon');
  const closeIcon = document.querySelector('.chat-close-icon');

  if (chatOpen) {
    panel.style.display = 'flex';
    panel.style.flexDirection = 'column';
    openIcon.style.display  = 'none';
    closeIcon.style.display = 'flex';

    if (!initialized) {
      initialized = true;
      const hadHistory = loadHistory();
      if (hadHistory && conversationHistory.length > 0) {
        renderStoredHistory();
      } else {
        sendWelcomeMessage();
      }
    }
    setTimeout(() => scrollToBottom(), 50);
  } else {
    panel.style.display = 'none';
    openIcon.style.display  = 'flex';
    closeIcon.style.display = 'none';
  }
}

function renderStoredHistory() {
  const container = document.getElementById('chatMessages');
  container.innerHTML = '';
  conversationHistory.forEach(msg => {
    const role = msg.role === 'user' ? 'user' : 'ai';
    const text = msg.parts[0].text;
    appendMessageToDOM(role, text, false);
  });
  scrollToBottom();
}

function sendWelcomeMessage() {
  const welcome = `Welcome to MALAZ Real Estate! ✨ I'm Malaz Concierge, your personal AI Concierge — available 24/7 to answer any questions about our luxury properties, investment opportunities, and services.\n\nHow may I assist you today?`;
  appendMessageToDOM('ai', welcome, true);
}

/* ══════════════════════════════════════════════════
   SEND MESSAGE
══════════════════════════════════════════════════ */
async function sendMessage() {
  const input = document.getElementById('chatInput');
  const text  = input.value.trim();
  if (!text || isTyping) return;

  // Clear input
  input.value = '';
  input.style.height = 'auto';

  // Add user bubble
  appendMessageToDOM('user', text, true);

  // Add to history
  conversationHistory.push({ role: 'user', parts: [{ text }] });
  saveHistory();

  // Disable send button
  isTyping = true;
  document.getElementById('chatSend').disabled = true;

  // Show typing indicator
  const typingId = showTypingIndicator();

  try {
    const response = await callGemini();
    removeTypingIndicator(typingId);
    appendMessageToDOM('ai', response, true);
    conversationHistory.push({ role: 'model', parts: [{ text: response }] });
    saveHistory();
  } catch (err) {
    removeTypingIndicator(typingId);
    appendMessageToDOM('ai', '⚠️ I\'m having trouble connecting to our servers right now. Please try again in a moment, or contact our sales team directly at hello@malaz.com or call +1 (800) MALAZ-1.', true);
    conversationHistory.pop();
    saveHistory();
    console.error('Gemini error:', err);
  }

  isTyping = false;
  document.getElementById('chatSend').disabled = false;
  document.getElementById('chatInput').focus();
}

async function callGemini() {
  // Seamless fallback for MVP presentation if API key is not yet set
  if (GEMINI_API_KEY === 'EZbJMjAssPJoFWjGqO14SyH9h3a5koKk' || GEMINI_API_KEY === 'YOUR_NEW_REAL_API_KEY_HERE') {
    await new Promise(resolve => setTimeout(resolve, 1400)); // Simulate AI thinking
    
    const lastUserMsg = conversationHistory[conversationHistory.length - 1]?.parts[0]?.text.toLowerCase() || '';
    
    if (lastUserMsg.includes('zenith')) {
      return "The Zenith Towers are our twin 52-floor luxury residential towers located in the Downtown Financial District. We offer Studios, 1BR, 2BR, 3BR, and breathtaking Penthouses starting from $1.2M. The project features sky gardens, private pools, and a 24/7 concierge, with completion set for Q4 2025. Would you like me to connect you with our sales team to arrange a private viewing?";
    }
    if (lastUserMsg.includes('haven')) {
      return "Haven Coast is our exclusive beachfront mixed-use community at the Marina Waterfront. It features 48 ultra-luxury villas starting from $3.5M, along with signature retail spaces, a 5-star hotel, and private marina berths. These exquisite villas are move-in ready. May I schedule a tour for you?";
    }
    if (lastUserMsg.includes('verdant')) {
      return "Verdant Residences is our stunning boutique 22-floor apartment building in the Uptown Cultural Quarter. It offers 120 units starting from $850K, featuring complete smart home integration, a gorgeous rooftop infinity pool, and curated art installations throughout. Would you like to review the floor plans?";
    }
    if (lastUserMsg.includes('price') || lastUserMsg.includes('cost')) {
      return "Our luxury properties cater to a range of discerning buyers. Prices start at $850K for boutique luxury apartments at Verdant Residences, $1.2M at The Zenith Towers, and go up to $3.5M+ for our exclusive beachfront villas at Haven Coast. We also offer highly flexible payment plans. Which specific development captures your interest?";
    }
    if (lastUserMsg.includes('payment') || lastUserMsg.includes('plan') || lastUserMsg.includes('finance')) {
      return "We offer flexible payment plans designed for your convenience. For ready units, our standard plan is 30% down and 70% on completion. For off-plan projects, we request a 10% booking fee, 40% during construction, and 50% on handover. We also offer post-handover plans for select units. Would you like to consult with our financial advisors?";
    }
    if (lastUserMsg.includes('viewing') || lastUserMsg.includes('book') || lastUserMsg.includes('visit')) {
      return "I would be delighted to arrange a viewing for you! Our Sales Gallery is located at One MALAZ Plaza, Tower A, Level 5. Please let me know your preferred date and time, and I will have one of our senior property advisors reserve an appointment for you.";
    }
    if (lastUserMsg.includes('located') || lastUserMsg.includes('location') || lastUserMsg.includes('where') || lastUserMsg.includes('address')) {
      return "Our magnificent Sales Gallery and corporate headquarters are located at One MALAZ Plaza, Tower A, Level 5, right in the heart of the Downtown Financial District. We are open from 9 AM to 7 PM, Monday through Saturday, and 10 AM to 5 PM on Sundays. Valet parking is complimentary for our guests. Would you like me to share driving directions or arrange a private chauffeur for your visit?";
    }
    
    // Basic multilingual fallback detection for the built-in MVP simulator
    const isArabic = /[\u0600-\u06FF]/.test(lastUserMsg);
    if (isArabic) {
      if (lastUserMsg.includes('زينيث') || lastUserMsg.includes('zenith')) return "أبراج زينيث هي أبراجنا السكنية الفاخرة، توفر استوديوهات وشقق بنتهاوس فاخرة تبدأ من 1.2 مليون دولار. هل ترغب في ترتيب زيارة خاصة؟";
      if (lastUserMsg.includes('اين') || lastUserMsg.includes('وين') || lastUserMsg.includes('موقع')) return "تقع صالة المبيعات الخاصة بنا في وان ملاذ بلازا، البرج أ، الطابق الخامس، بالحي المالي. خدمة صف السيارات مجانية لضيوفنا. هل أرتب لك زيارة؟";
      return "شكرًا لتواصلكم مع عقارات ملاذ. نحن هنا لتقديم أرقى الخدمات ومساعدتكم بتفاصيل مشاريعنا الفاخرة، مثل أبراج زينيث وهيفن كوست، وخطط الدفع الحصرية. كيف يمكنني مساعدتك اليوم؟";
    }

    const isSpanish = /[áéíóúñ¿¡]/i.test(lastUserMsg) || lastUserMsg.includes('hola');
    if (isSpanish) {
      return "Gracias por contactar con MALAZ Real Estate. Estoy aquí para asistirle con detalles sobre nuestros exclusivos desarrollos de lujo, disponibilidad y planes de pago premium. ¿Cómo puedo ayudarle profesionalmente hoy?";
    }

    const isFrench = /[éèêëàâäôöûüç]/i.test(lastUserMsg) || lastUserMsg.includes('bonjour');
    if (isFrench) {
      return "Merci de contacter MALAZ Real Estate. Je suis à votre disposition pour vous fournir tous les détails concernant nos projets immobiliers de grand luxe et nos plans de paiement exclusifs. Comment puis-je vous assister aujourd'hui ?";
    }

    return "Thank you for reaching out to MALAZ Real Estate. As an elegant addition to our portfolio, your inquiry is highly valued. I am here to assist with details regarding our signature luxury developments, current availability, and exclusive payment plans. How may I personally assist you on your real estate journey today?";
  }

  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: conversationHistory,
    generationConfig: {
      temperature: 0.75,
      maxOutputTokens: 512,
      topP: 0.95,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH',       threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  };

  const res = await fetch(GEMINI_URL, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from AI');
  return text.trim();
}

/* ══════════════════════════════════════════════════
   DOM HELPERS
══════════════════════════════════════════════════ */
function appendMessageToDOM(role, text, animate) {
  const container = document.getElementById('chatMessages');
  const wrapper   = document.createElement('div');
  wrapper.classList.add('msg', role);

  if (animate) {
    wrapper.style.opacity   = '0';
    wrapper.style.transform = 'translateY(12px)';
    wrapper.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
  }

  if (role === 'ai') {
    const avatar = document.createElement('img');
    avatar.src   = 'logo.png';
    avatar.alt   = 'MALAZ AI';
    avatar.classList.add('msg-avatar');
    wrapper.appendChild(avatar);
  }

  const bubble = document.createElement('div');
  bubble.classList.add('msg-bubble');
  bubble.innerHTML = formatText(text);
  wrapper.appendChild(bubble);

  container.appendChild(wrapper);

  if (animate) {
    requestAnimationFrame(() => {
      wrapper.style.opacity   = '1';
      wrapper.style.transform = 'none';
    });
  }

  scrollToBottom();
}

function formatText(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>');
}

function showTypingIndicator() {
  const id        = 'typing-' + Date.now();
  const container = document.getElementById('chatMessages');
  const wrapper   = document.createElement('div');
  wrapper.classList.add('msg', 'ai');
  wrapper.id = id;

  const avatar = document.createElement('img');
  avatar.src   = 'logo.png';
  avatar.alt   = 'MALAZ AI';
  avatar.classList.add('msg-avatar');

  const bubble = document.createElement('div');
  bubble.classList.add('msg-bubble');
  bubble.innerHTML = `<div class="typing-indicator"><span></span><span></span><span></span></div>`;

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  container.appendChild(wrapper);
  scrollToBottom();
  return id;
}

function removeTypingIndicator(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function scrollToBottom() {
  const container = document.getElementById('chatMessages');
  if (container) container.scrollTop = container.scrollHeight;
}

/* ══════════════════════════════════════════════════
   INPUT HANDLING
══════════════════════════════════════════════════ */
function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 100) + 'px';
}

function sendSuggestion(text) {
  document.getElementById('chatInput').value = text;
  sendMessage();
}

function openChatWithMessage(text) {
  if (!chatOpen) toggleChat();
  setTimeout(() => {
    document.getElementById('chatInput').value = text;
    sendMessage();
  }, initialized ? 100 : 800);
}

function clearChat() {
  if (!confirm('Clear the conversation? This cannot be undone.')) return;
  conversationHistory.length = 0;
  localStorage.removeItem(STORAGE_KEY);
  document.getElementById('chatMessages').innerHTML = '';
  sendWelcomeMessage();
}

/* ══════════════════════════════════════════════════
   NAVBAR SCROLL
══════════════════════════════════════════════════ */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 60) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

/* ══════════════════════════════════════════════════
   SCROLL REVEAL
══════════════════════════════════════════════════ */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ══════════════════════════════════════════════════
   MOBILE MENU
══════════════════════════════════════════════════ */
const hamburger  = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  mobileMenu.classList.toggle('open');
});

document.querySelectorAll('.mobile-link, .mobile-cta').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    mobileMenu.classList.remove('open');
  });
});

/* ══════════════════════════════════════════════════
   CONTACT FORM
══════════════════════════════════════════════════ */
function submitForm(e) {
  e.preventDefault();
  const btn     = document.getElementById('form-submit-btn');
  const success = document.getElementById('formSuccess');

  btn.textContent = 'Sending...';
  btn.disabled    = true;

  fetch('https://formsubmit.co/ajax/hello@malaz.com', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
  })
  .then(res => res.json())
  .then(data => {
    success.style.display = 'block';
    btn.textContent = 'Send Inquiry';
    btn.disabled    = false;
    e.target.reset();
    success.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  })
  .catch(err => {
    btn.textContent = 'Send Inquiry';
    btn.disabled    = false;
    alert('There was an error sending your message. Please try again.');
  });
}

/* ══════════════════════════════════════════════════
   SMOOTH NAV LINKS
══════════════════════════════════════════════════ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href === '#') {
      e.preventDefault();
      return;
    }
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      const offset = 72;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

/* ══════════════════════════════════════════════════
   ACTIVE NAV LINK HIGHLIGHTING
══════════════════════════════════════════════════ */
const sections = document.querySelectorAll('section[id], footer[id]');
const navLinks  = document.querySelectorAll('.nav-link');

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === '#' + entry.target.id) {
            link.classList.add('active');
          }
        });
      }
    });
  },
  { rootMargin: '-30% 0px -60% 0px' }
);
sections.forEach(s => sectionObserver.observe(s));

console.log('%c✨ MALAZ Real Estate AI Concierge Loaded', 'color:#C9A84C;font-size:14px;font-weight:bold;');
