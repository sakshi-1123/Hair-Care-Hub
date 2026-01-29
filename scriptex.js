//window.addEventListener('message', function(event) {
  //console.log('[EXP.HTML] got message', event && event.data);
  //if (!event.data) return;
  //if (event.data.action !== 'openPlanner') return;
try{ window.name = 'haircareApp'; }catch(e){}
// Navigation and Porosity Test logic
document.addEventListener('DOMContentLoaded', function() {
  // --- Porosity card modal data ---
  const porosityInfo = {
    low: {
      title: 'Low porosity hair',
      intro: 'Low porosity hair has cuticles that lie flat and resist moisture. It requires specific care to help products penetrate.',
      tips: [
        'Use lighter, water-based formulations and leave-ins',
        'Apply heat (steam or warm towel) when deep conditioning',
        'Clarify occasionally to remove buildup that blocks absorption'
      ]
    },
    normal: {
      title: 'Normal porosity hair',
      intro: 'Normal porosity hair absorbs and retains moisture well. It responds predictably to common products and routines.',
      tips: [
        'Maintain a balanced routine with moisturizing shampoos and conditioners',
        'Use protein treatments occasionally to maintain strength',
        'Protect from excessive heat and chemical processing'
      ]
    },
    high: {
      title: 'High porosity hair',
      intro: 'High porosity hair absorbs moisture quickly but also loses it quickly due to gaps in the cuticle. Sealing is important.',
      tips: [
        'Use richer creams, oils, and butters to seal moisture',
        'Incorporate regular protein treatments to strengthen gaps',
        'Avoid frequent harsh chemical or heat treatments'
      ]
    }
  };
//});

  // Modal wiring
  const modal = document.getElementById('porosityModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalList = document.getElementById('modalList');
  const modalClose = document.getElementById('modalClose');

  function openModal(type) {
    const data = porosityInfo[type] || {};
    modalTitle.textContent = data.title || 'Porosity info';
    modalBody.textContent = data.intro || '';
    modalList.innerHTML = '';
    if (Array.isArray(data.tips)) {
      const ul = document.createElement('ul');
      data.tips.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      modalList.appendChild(ul);
    }
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    // trap focus to modal
    modalClose.focus();
  }

  function closeModal() {
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('.learn-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const t = this.dataset.type;
      openModal(t);
    });
  });

  modalClose.addEventListener('click', closeModal);
  document.getElementById('porosityBackdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeModal(); });

  const navLinks = document.querySelectorAll('nav.links a[data-section]');
  const allSections = [
    document.getElementById('hero'),
    document.getElementById('test'),
    document.getElementById('learn'),
    document.getElementById('planner'),
    document.getElementById('ingredient'),
    document.getElementById('remedies'), // NEW: Home Remedies
  ];

  function showSection(id) {
    allSections.forEach(sec => {
      if (!sec) return;
      if (sec.id === id) {
        sec.style.display = (sec.id === 'hero') ? 'flex' : '';
      } else {
        sec.style.display = 'none';
      }
    });
    navLinks.forEach(link => {
      if (link.dataset.section === id) {
        link.setAttribute('aria-current', 'page');
        link.classList.add('active-link');
      } else {
        link.removeAttribute('aria-current');
        link.classList.remove('active-link');
      }
    });
    if (id === 'test') {
      initQuiz();
    }
  }

  // Expose showSection globally so external pages (Streamlit) can call it
  window.showSection = showSection;

  // ---------- NEW: Listen for external messages (e.g. Streamlit) ----------
  // Streamlit opens a window by name and posts { action: 'openPlanner', porosity: 'low'|'normal'|'high' }
  window.addEventListener('message', function(event) {
    try {
      if (!event || !event.data) return;
      const data = event.data;
      
      if (data.action === 'showPlanner') {
        // Call showSection to navigate to planner
        if (typeof window.showSection === 'function') {
          window.showSection('planner');
        }
        // Also activate the correct porosity tab
        if (typeof updatePlannerTabs === 'function') {
          updatePlannerTabs(data.porosity || 'normal', false);
        }
        return;
      }
      
      if (data.action !== 'openPlanner') return;

      const por = (data.porosity || 'normal').toLowerCase();
      // Show the planner section
      showSection('planner');

      // Use the existing planner tab updater to activate the right tab
      if (typeof updatePlannerTabs === 'function') {
        updatePlannerTabs(por, false);
      } else {
        // fallback: ensure plan panels reflect porosity
        document.querySelectorAll('.plan').forEach(planEl => {
          if (!planEl.id) return;
          const planName = planEl.id.replace('plan', '').toLowerCase();
          planEl.style.display = (planName === por) ? '' : 'none';
        });
      }

      // Scroll to planner and save last porosity
      document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      try { localStorage.setItem('lastPlannerPorosity', por); } catch (e) {}
    } catch (err) {
      // silently ignore malformed messages
      console.warn('message handler error', err);
    }
  });
  // ----------------------------------------------------------------------

  // --- MODIFICATION: Handle nav links to open external Streamlit app ---
  navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const sectionId = this.dataset.section;

      if (sectionId === 'ingredient') {
        // Issue 2: Open style1.py in a new window with default porosity
        // NOTE: The URL has been updated to the typical Streamlit local host address
        const defaultPorosity = 'normal';
        const targetUrl = `http://localhost:8501/?porosity=${defaultPorosity}`;
        window.open(targetUrl, '_blank');
      } else {
        // Standard in-page navigation
        showSection(sectionId);
      }
    });
  });

  // Show only hero on load
  showSection('hero');

  // Footer year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Porosity Test / Learn button navigation (hero buttons)
  const takeTestBtnEl = document.getElementById('takeTestBtn');
  const learnMoreBtnEl = document.getElementById('learnMoreBtn');
  if (takeTestBtnEl) {
    takeTestBtnEl.addEventListener('click', function(e) {
      e.preventDefault();
      showSection('test');
      // scroll the question into view after navigation
      const qEl = document.getElementById('question');
      if (qEl) qEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
  if (learnMoreBtnEl) {
    learnMoreBtnEl.addEventListener('click', function(e) {
      e.preventDefault();
      showSection('learn');
      const learnEl = document.getElementById('learn');
      if (learnEl) learnEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // --- Quiz implementation ---
  let quizInitialized = false;
  let currentIndex = 0;
  let answers = []; // store selected option index per question

  const questions = [
    {
      q: "How does your hair feel after washing?",
      options: [
        { text: "Feels heavy and resists water", score: 0 },
        { text: "Feels normal; manageable", score: 1 },
        { text: "Dries quickly and feels dry", score: 2 }
      ]
    },
    {
      q: "How long does it take for products to absorb?",
      options: [
        { text: "They sit on top for a long time", score: 0 },
        { text: "Absorbs within a short time", score: 1 },
        { text: "Products absorb immediately", score: 2 }
      ]
    },
    {
      q: "How would you describe your hair texture when dry?",
      options: [
        { text: "Slick and soft, resistant to moisture", score: 0 },
        { text: "Wavy or Curly", score: 1 },
        { text: "Rough, frizzy, or overly dry", score: 2 }
      ]
    },
    {
      q: "How does your hair react to humidity?",
      options: [
        { text: "Doesn't change much", score: 0 },
        { text: "Some change but manageable", score: 1 },
        { text: "Becomes frizzy or puffy quickly", score: 2 }
      ]
    },
    {
      q: "How often do you need to reapply moisture(eg.oil,serum)?",
      options: [
        { text: "Once a week or less", score: 0 },
        { text: "Every few days", score: 1 },
        { text: "Every day", score: 2 }
      ]
    },
    {
      q: "Do you color or use chemicals to permanently straighten curly or wavy hair?",
      options: [
        { text: "No", score: 0 },
        { text: "Sometimes", score: 1 },
        { text: "Yes", score: 2 }
      ]
    },
    {
      q: "How quickly does your hair get frizzy in humid weather?",
      options: [
        { text: "Hardly ever", score: 0 },
        { text: "Sometimes", score: 1 },
        { text: "Almost instantly", score: 2 }
      ]
    },
    {
      q: "When you run your fingers down a strand, how does it feel?",
      options: [
        { text: "Very smooth", score: 0 },
        { text: "Mostly smooth with slight texture", score: 1 },
        { text: "Bumpy or rough", score: 2 }
      ]
    },
    {
      q: "How does your hair react to water during the washing?",
      options: [
        { text: "Water takes time to soak in", score: 0 },
        { text: "Hair gets wet evenly", score: 1 },
        { text: "Water absorbs instantly", score: 2 }
      ]
    },
    {
      q: "How quickly does your hair dry after washing?",
      options: [
        { text: "4+ hours", score: 0 },
        { text: "1-3 hours", score: 1 },
        { text: "Less than 1 hour", score: 2 }
      ]
    }
  ];

  // Elements
  const progressText = document.getElementById('progressText');
  const bar = document.getElementById('bar');
  const questionEl = document.getElementById('question');
  const optionsEl = document.getElementById('options');
  const backBtn = document.getElementById('backBtn');
  const nextBtn = document.getElementById('nextBtn');
  const floatBtn = document.getElementById('postFloatBtn'); // Corrected ID usage for float button
  const resultCard = document.getElementById('resultCard');
  const resultIntro = document.getElementById('resultIntro');
  const resultChip = document.getElementById('resultChip');
  const resultTitle = document.getElementById('resultTitle');
  const resultDesc = document.getElementById('resultDesc');

  function initQuiz() {
    if (quizInitialized) return;
    quizInitialized = true;
    currentIndex = 0;
    answers = Array(questions.length).fill(null);
    renderQuestion(currentIndex);
    updateProgress();

    if (backBtn) {
      backBtn.addEventListener('click', function() {
        if (currentIndex > 0) {
          currentIndex--;
          renderQuestion(currentIndex);
          updateProgress();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function() {
        // if on last question and answered -> show result
        if (currentIndex === questions.length - 1) {
          // ensure answered
          if (answers[currentIndex] == null) return;
          showResult();
          return;
        }
        if (answers[currentIndex] == null) return; // require answer
        currentIndex++;
        renderQuestion(currentIndex);
        updateProgress();
      });
    }

    if (floatBtn) {
      floatBtn.addEventListener('click', function() {
      alert("Float test is an alternative simple at-home test...");
      });
    }
  }

  // expose initQuiz globally so other scripts (e.g. the header/learn navigation) can call it
  window.initQuiz = initQuiz;

  function renderQuestion(index) {
    const q = questions[index];
    if (!q) return;
    // question text
    if (questionEl) questionEl.textContent = q.q;
    // options
    if (!optionsEl) return;
    optionsEl.innerHTML = '';
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.textContent = opt.text;
      btn.setAttribute('data-index', i);
      // mark previously selected
      if (answers[index] === i) btn.classList.add('selected');
      btn.addEventListener('click', function() {
        // clear selected class for siblings
        Array.from(optionsEl.children).forEach(c => c.classList.remove('selected'));
        btn.classList.add('selected');
        answers[index] = i;
        // enable next if answered
        if (nextBtn) nextBtn.disabled = false;
        // update progress immediately when an option is selected
        updateProgress();
        // if we selected on last question, change button text
        if (currentIndex === questions.length - 1 && nextBtn) {
          nextBtn.textContent = 'Finish';
        }
      });
      optionsEl.appendChild(btn);
    });

    // Update back/next button states
    if (backBtn) backBtn.disabled = index === 0;
    if (nextBtn) {
      nextBtn.disabled = answers[index] == null;
      nextBtn.textContent = (index === questions.length - 1) ? 'Finish' : 'Next';
    }
    // hide result card while taking quiz
    if (resultCard) resultCard.style.display = 'none';
    if (resultIntro) resultIntro.style.display = '';
  }

  function updateProgress() {
    const answeredCount = answers.filter(a => a != null).length;
    const pct = Math.round((answeredCount / questions.length) * 100);
    if (progressText) progressText.textContent = `Question ${currentIndex + 1} of ${questions.length} • ${pct}% Complete`;
    if (bar) bar.style.width = pct + '%';
    // show post-quiz options when complete
    const postOpts = document.getElementById('postQuizOptions');
    if (postOpts) {
      // Logic for showing post-quiz options is only needed after a complete result or finish, so keep it in showResult for now
      // This line is from the original but might be premature if not used for a full 100% check here.
      // if (pct === 100) postOpts.style.display = 'flex'; else postOpts.style.display = 'none';
    }
  }

  // post-quiz options wiring (buttons in the quiz panel)
  (function wirePostQuizButtons(){
    const postShow = document.getElementById('postShowResultBtn');
    const postRetake = document.getElementById('postRetakeBtn');
    const postFloat = document.getElementById('floatTestBtn');
     // --- FLOAT TEST MAIN BUTTON WIRING (Try Float Test button) ---
const floatTestBtn = document.getElementById("floatTestBtn");
if (floatTestBtn) {
    floatTestBtn.addEventListener("click", function (e) {
        e.preventDefault();
        if (typeof openFloatModal === "function") {
            openFloatModal();
        } else {
            console.error("openFloatModal() not found");
        }
    });
}
    if (postShow) postShow.addEventListener('click', function(e){ e.preventDefault(); showResult(); });
    if (postRetake) postRetake.addEventListener('click', function(e){
      e.preventDefault();
      answers = Array(questions.length).fill(null);
      currentIndex = 0;
      renderQuestion(0);
      updateProgress();
      if (resultCard) resultCard.style.display = 'none';
      const postOpts = document.getElementById('postQuizOptions');
      if (postOpts) postOpts.style.display = 'none';
      // Re-enable all planner tabs when retaking the quiz
      updatePlannerTabs('normal', true); 
    });
    if (postFloat) postFloat.addEventListener('click', function(e){
      e.preventDefault();
      alert("Float test is an alternative simple at-home test...");
    });
    
  })();

  /**
   * Disables all tabs except the result type, or resets all if reset is true.
   * NOTE: This function is now correctly scoped to only affect tabs within the #planner section.
   * @param {string} resultType 'low', 'normal', or 'high'
   * @param {boolean} [reset=false] If true, enables all tabs and sets 'normal' as active.
   */
  function updatePlannerTabs(resultType, reset = false) {
    // FIX: Only select tabs within the #planner section
    const tabs = Array.from(document.querySelectorAll('#planner .tabs .tab'));
    
    tabs.forEach(tab => {
        const planType = tab.dataset.plan;
        const isResultTab = planType === resultType;

        if (reset) {
            tab.removeAttribute('disabled');
            const isActive = planType === 'normal';
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
            tab.tabIndex = isActive ? 0 : -1;
        } else {
            // After test result
            if (isResultTab) {
                tab.removeAttribute('disabled');
                tab.classList.add('active'); // ensure it's active
                tab.setAttribute('aria-selected', 'true');
                tab.tabIndex = 0;
            } else {
                // Other tabs are disabled and inactive
                tab.setAttribute('disabled', 'true');
                tab.classList.remove('active');
                tab.setAttribute('aria-selected', 'false');
                tab.tabIndex = -1;
            }
        }
    });

    // Show/hide the relevant plan section after update
    const typeToShow = reset ? 'normal' : resultType;
    document.querySelectorAll('.plan').forEach(planEl => {
        if (!planEl.id) return;
        const planName = planEl.id.replace('plan', '').toLowerCase();
        if (planName === typeToShow) {
            planEl.style.display = '';
        } else {
            planEl.style.display = 'none';
        }
    });
  }

  // <-- add this line so other pages (or external links) can call updatePlannerTabs()
  window.updatePlannerTabs = updatePlannerTabs;

  // --- Planner tab logic (ARIA tablist + keyboard navigation) ---
  (function setupPlannerTabs() {
    const tabs = Array.from(document.querySelectorAll('#planner .tabs .tab'));
    if (!tabs || !tabs.length) return;
    const plans = {
      low: document.getElementById('planLow'),
      normal: document.getElementById('planNormal'),
      high: document.getElementById('planHigh')
    };

    function activateTab(tab) {
      // NEW CHECK: Prevent switching if the tab is disabled
      if (tab.hasAttribute('disabled')) return; 

      const planName = tab.dataset.plan || 'normal';
      // update tabs
      tabs.forEach(t => {
        const selected = t === tab;
        t.classList.toggle('active', selected);
        t.setAttribute('aria-selected', selected ? 'true' : 'false');
        t.tabIndex = selected ? 0 : -1;
      });
      // show/hide panels and focus the active panel
      Object.keys(plans).forEach(key => {
        const el = plans[key];
        if (!el) return;
        const show = key === planName;
        el.style.display = show ? '' : 'none';
        if (show) {
          el.setAttribute('tabindex', '-1');
          // move focus into the panel for screen reader users
          el.focus({ preventScroll: true });
        }
      });
      // focus the active tab (for click activation we keep focus)
      tab.focus({ preventScroll: true });
    }

    // keyboard helpers
    function focusNext(currentIndex) {
      // Find the next *enabled* tab
      let nextIndex = (currentIndex + 1) % tabs.length;
      while (tabs[nextIndex].hasAttribute('disabled') && nextIndex !== currentIndex) {
          nextIndex = (nextIndex + 1) % tabs.length;
          // Prevent infinite loop if all are disabled
          if(nextIndex === currentIndex) return; 
      }
      tabs[nextIndex].focus();
      activateTab(tabs[nextIndex]);
    }
    function focusPrev(currentIndex) {
      // Find the previous *enabled* tab
      let prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      while (tabs[prevIndex].hasAttribute('disabled') && prevIndex !== currentIndex) {
          prevIndex = (prevIndex - 1 + tabs.length) % tabs.length;
          if(prevIndex === currentIndex) return;
      }
      tabs[prevIndex].focus();
      activateTab(tabs[prevIndex]);
    }

    // wire events
    tabs.forEach((t, i) => {
      // ensure roles/attributes
      t.setAttribute('role', 'tab');
      t.tabIndex = t.classList.contains('active') ? 0 : -1;

      t.addEventListener('click', function() {
        if (t.hasAttribute('disabled')) return; // Safety check
        activateTab(t);
      });

      t.addEventListener('keydown', function(e) {
        if (t.hasAttribute('disabled')) return; // Safety check for keyboard
        switch (e.key) {
          case 'ArrowRight':
            e.preventDefault();
            focusNext(i);
            break;
          case 'ArrowLeft':
            e.preventDefault();
            focusPrev(i);
            break;
          case 'Home':
            e.preventDefault();
            // Find first *enabled* tab to focus/activate
            const firstEnabled = tabs.find(tab => !tab.hasAttribute('disabled')) || tabs[0];
            firstEnabled.focus();
            activateTab(firstEnabled);
            break;
          case 'End':
            e.preventDefault();
            // Find last *enabled* tab to focus/activate
            const lastEnabled = tabs.slice().reverse().find(tab => !tab.hasAttribute('disabled')) || tabs[tabs.length - 1];
            lastEnabled.focus();
            activateTab(lastEnabled);
            break;
          case 'Enter':
          case ' ':
            e.preventDefault();
            activateTab(t);
            break;
        }
      });
    });

    // initialize based on existing active or default to normal
    const initialTab = tabs.find(t => t.classList.contains('active')) || tabs.find(t => t.dataset.plan === 'normal') || tabs[0];
    if (initialTab) activateTab(initialTab);
  })();

  function showResult() {
    // compute score
    const total = answers.reduce((sum, sel, i) => {
      if (sel == null) return sum;
      return sum + (questions[i].options[sel].score || 0);
    }, 0);
    // average score
    const avg = total / questions.length;
    let type = 'normal';
    if (avg <= 0.66) type = 'low';
    else if (avg >= 1.33) type = 'high';

    const mapping = {
      low: {
        title: 'Low porosity',
        desc: 'Cuticles lay flat and resist moisture. Use heat or steam to help products absorb.',
        chipClass: 'chip low'
      },
      normal: {
        title: 'Normal porosity',
        desc: 'Balanced absorption and retention. Maintain a steady routine.',
        chipClass: 'chip normal'
      },
      high: {
        title: 'High porosity',
        desc: 'Absorbs moisture quickly but loses it fast — focus on sealing.',
        chipClass: 'chip high'
      }
    };

    const result = mapping[type];
    if (resultTitle) resultTitle.textContent = result.title;
    if (resultDesc) resultDesc.textContent = result.desc;
    if (resultChip) {
      resultChip.className = result.chipClass;
    }
    if (resultCard) resultCard.style.display = '';
    if (resultIntro) resultIntro.style.display = 'none';

    // *** NEW LOGIC: Disable non-result planner tabs (This only targets #planner now) ***
    updatePlannerTabs(type);

    // Show post-quiz options
    const postOpts = document.getElementById('postQuizOptions');
    if (postOpts) postOpts.style.display = 'flex';

    // scroll into view
    if (resultCard) resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // initialize quiz when the page loads if test already active
  if (document.getElementById('test') && document.getElementById('test').style.display !== 'none') {
    initQuiz();
  }

  // --- Remedy tab logic (NEW) ---
  (function setupRemedyTabs() {
    const tabs = Array.from(document.querySelectorAll('#remedies .tabs .tab'));
    if (!tabs || !tabs.length) return;
    const contents = {
      hairfall: document.getElementById('remedyHairfall'),
      dandruff: document.getElementById('remedyDandruff'),
    };

    function activateRemedyTab(tab) {
      const remedyName = tab.dataset.remedy || 'hairfall';
      // update tabs
      tabs.forEach(t => {
        const selected = t === tab;
        t.classList.toggle('active', selected);
        t.setAttribute('aria-selected', selected ? 'true' : 'false');
        t.tabIndex = selected ? 0 : -1;
      });
      // show/hide content panels
      Object.keys(contents).forEach(key => {
        const el = contents[key];
        if (!el) return;
        const show = key === remedyName;
        el.style.display = show ? '' : 'none';
        if (show) {
          el.setAttribute('tabindex', '-1');
          el.focus({ preventScroll: true });
        }
      });
      tab.focus({ preventScroll: true });
    }

    // keyboard navigation logic (simplified for this context)
    function focusNext(currentIndex) {
      const nextIndex = (currentIndex + 1) % tabs.length;
      tabs[nextIndex].focus();
      activateRemedyTab(tabs[nextIndex]);
    }
    function focusPrev(currentIndex) {
      const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      tabs[prevIndex].focus();
      activateRemedyTab(tabs[prevIndex]);
    }

    // wire events
    tabs.forEach((t, i) => {
      t.setAttribute('role', 'tab');
      t.tabIndex = t.classList.contains('active') ? 0 : -1;

      t.addEventListener('click', function() {
        // IMPORTANT: Because updatePlannerTabs is now correctly scoped, we don't need a disabled check here.
        activateRemedyTab(t);
      });

      t.addEventListener('keydown', function(e) {
        switch (e.key) {
          case 'ArrowRight':
            e.preventDefault();
            focusNext(i);
            break;
          case 'ArrowLeft':
            e.preventDefault();
            focusPrev(i);
            break;
          case 'Enter':
          case ' ':
            e.preventDefault();
            activateRemedyTab(t);
            break;
        }
      });
    });

    // initialize based on existing active or default to hairfall
    const initialTab = tabs.find(t => t.classList.contains('active')) || tabs.find(t => t.dataset.remedy === 'hairfall') || tabs[0];
    if (initialTab) activateRemedyTab(initialTab);
  })();


  // Navigation helper for Get Started -> Learn -> Proceed to Test
  (function(){
    const sections = {
      hero: document.getElementById('hero'),
      learn: document.getElementById('learn'),
      test: document.getElementById('test'),
      planner: document.getElementById('planner'),
      ingredient: document.getElementById('ingredient'),
      remedies: document.getElementById('remedies') // NEW: Home Remedies
    };

    function showSection(id){
      Object.keys(sections).forEach(k => {
        const el = sections[k];
        if(!el) return;
        // The hero section must retain its inline display:flex
        el.style.display = (k === 'hero') ? (k === id ? 'flex' : 'none') : (k === id ? '' : 'none');
      });
      // Update nav link state (this logic is duplicated from showSection above, but kept here as it was in the last script block)
      navLinks.forEach(link => {
        if (link.dataset.section === id) {
          link.setAttribute('aria-current', 'page');
          link.classList.add('active-link');
        } else {
          link.removeAttribute('aria-current');
          link.classList.remove('active-link');
        }
      });
      
      // focus heading for accessibility
      const shown = sections[id];
      if(shown){
        const h = shown.querySelector('h2, h1');
        if(h){
          h.tabIndex = -1; // ensure focusable
          h.focus({preventScroll:false});
        }
      }
    }

    // wire nav links (already done above, but re-wiring the logic that was in the last script block)
    // NOTE: The main navLinks wiring is now handled above to intercept 'ingredient'.

    // Get Started button shows Learn first
    const getStarted = document.getElementById('getStartedBtn');
    if(getStarted){
      getStarted.addEventListener('click', function(e){
        e.preventDefault();
        // The original code here used a flyout panel which contained learn/test buttons. 
        // We will keep the flyout panel logic from below. This button is only used for the panel now.
      });
    }

    // Proceed to Test from Learn
    const proceedBtn = document.getElementById('proceedToTest');
    if(proceedBtn){
      proceedBtn.addEventListener('click', function(e){
        e.preventDefault();
        showSection('test');
        // initialize quiz if needed
        if(typeof initQuiz === 'function') initQuiz();
        const q = document.getElementById('question') || document.querySelector('#test h2');
        if(q) q.tabIndex = -1, q.focus();
      });
    }

    // Wire See recommended routine button from result card
    const productAnalysisBtn = document.getElementById('productAnalysisBtn');

    if (productAnalysisBtn){
      productAnalysisBtn.addEventListener('click', function(e){
        e.preventDefault();

        // 1. Find the porosity result from the enabled planner tab (which was set by showResult)
        const recommendedTab = document.querySelector('#planner .tabs .tab:not([disabled])');
        let userPorosity = 'normal'; // Default value

        if (recommendedTab) {
            // Get the porosity type from the data-plan attribute of the enabled tab
            userPorosity = recommendedTab.dataset.plan || 'normal';
        }
        
        // 2. Construct the URL to launch style1.py with the porosity as a query parameter
        // NOTE: The URL has been updated to the typical Streamlit local host address
        const targetUrl = `http://localhost:8501/?porosity=${userPorosity}`;

        // 3. Open the Streamlit application in a new tab/window
        window.open(targetUrl, '_blank');
        
        // No need to call showSection('planner') as the user is being directed to the external tool.
      });
    }

    // hero buttons (the inline ones which are now likely defunct based on HTML structure but included for completeness)
    document.getElementById('learnMoreBtn')?.addEventListener('click', function(e){ e.preventDefault(); showSection('learn'); document.getElementById('proceedToTest')?.focus(); });
    document.getElementById('takeTestBtn')?.addEventListener('click', function(e){ e.preventDefault(); showSection('test'); if(typeof initQuiz === 'function') initQuiz(); });

    // start at hero by default
    // showSection('hero'); // already called above

    // Header Get Started panel toggle
    const panelToggle = document.getElementById('getStartedBtn');
    const panel = document.getElementById('getStartedPanel');
    const panelLearn = document.getElementById('panelLearnBtn');
    const panelTest = document.getElementById('panelTestBtn');

    function openPanel(){
      if(panel){ panel.style.display = 'block'; panel.setAttribute('aria-hidden','false'); panelToggle.setAttribute('aria-expanded','true'); }
    }
    function closePanel(){
      if(panel){ panel.style.display = 'none'; panel.setAttribute('aria-hidden','true'); panelToggle.setAttribute('aria-expanded','false'); }
    }

    panelToggle?.addEventListener('click', function(e){
      e.preventDefault();
      if(panel && panel.style.display === 'block') closePanel(); else openPanel();
    });

    // clicking outside closes panel
    document.addEventListener('click', function(e){
      if(!panel) return;
      if(panel.style.display !== 'block') return;
      if(panel.contains(e.target) || panelToggle.contains(e.target)) return;
      closePanel();
    });

    panelLearn?.addEventListener('click', function(e){ e.preventDefault(); closePanel(); showSection('learn'); document.getElementById('proceedToTest')?.focus(); });
    panelTest?.addEventListener('click', function(e){ e.preventDefault(); closePanel(); showSection('test'); if(typeof initQuiz === 'function') initQuiz(); });

  })();

  // Mobile nav toggle: opens/closes the .links-inner menu and manages aria state
  (function(){
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('siteNav');
    if(!toggle || !menu) return;
    function closeMenu(){
      menu.classList.remove('show');
      toggle.setAttribute('aria-expanded','false');
    }
    function openMenu(){
      menu.classList.add('show');
      toggle.setAttribute('aria-expanded','true');
      // focus first item for keyboard users
      var first = menu.querySelector('.nav-link'); if(first) first.focus();
    }
    toggle.addEventListener('click', function(e){
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      if(expanded) closeMenu(); else openMenu();
    });
    document.addEventListener('click', function(e){
      if(!menu.contains(e.target) && !toggle.contains(e.target)){
        closeMenu();
      }
    });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape') closeMenu();
    });
  })();

// --- AUTO-SHOW SECTION BASED ON URL HASH ---
document.addEventListener("DOMContentLoaded", function () {
  const hash = window.location.hash;
  if (hash) {
    const sectionId = hash.replace("#", "");
    const section = document.getElementById(sectionId);
    if (section) {
      // Hide other sections
      document.querySelectorAll("main > section").forEach(sec => {
        if (sec.id === sectionId) {
          sec.style.display = (sec.id === "hero") ? "flex" : "";
        } else {
          sec.style.display = "none";
        }
      });

      // Update nav active state
      document.querySelectorAll("nav a[data-section]").forEach(link => {
        if (link.dataset.section === sectionId) {
          link.classList.add("active-link");
        } else {
          link.classList.remove("active-link");
        }
      });

      // Optional: scroll to section
      //section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
});

// --- AUTO-ACTIVATE PLANNER ON PAGE LOAD IF ?porosity QUERY PARAM EXISTS ---
window.addEventListener('load', function() {
  const params = new URLSearchParams(window.location.search);
  const porosity = (params.get('porosity') || '').toLowerCase();
  const hash = window.location.hash;

  // Check if porosity query param exists and is valid
  if (porosity && ['low', 'normal', 'high'].includes(porosity)) {
    // Show planner section
    showSection('planner');
    
    // Activate the correct porosity tab
    if (typeof window.updatePlannerTabs === 'function') {
      window.updatePlannerTabs(porosity, false);
    }
    
    // Scroll to planner smoothly
    const plannerEl = document.getElementById('planner');
    if (plannerEl) {
      setTimeout(() => plannerEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    }
  }
});

// --- LISTEN FOR POSTMESSAGE FROM STREAMLIT ---
window.addEventListener('message', function(event) {
  try {
    if (!event || !event.data) return;
    const data = event.data;
    
    if (data.action === 'showPlanner') {
      // Navigate to planner section
      if (typeof window.showSection === 'function') {
        window.showSection('planner');
      }
      
      // Activate the correct porosity tab
      if (typeof window.updatePlannerTabs === 'function') {
        window.updatePlannerTabs(data.porosity || 'normal', false);
      }
      
      // Scroll into view
      const plannerEl = document.getElementById('planner');
      if (plannerEl) {
        plannerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
  } catch (err) {
    console.warn('message handler error:', err);
  }
});

});  // <- closing bracket for DOMContentLoaded

// ensure modal exists in DOM; if you placed modal at end of body this will find it
document.addEventListener('DOMContentLoaded', function () {
  (function wireFloatModal() {
const modal = document.getElementById('floatTestModal');
  if (!modal) return;

  const backdrop = document.getElementById('floatModalBackdrop');
  const content = document.getElementById('floatModalContent');
  const btnClose = document.getElementById('floatClose');
  const btnLow = document.getElementById('floatLow');
  const btnNormal = document.getElementById('floatNormal');
  const btnHigh = document.getElementById('floatHigh');

  function openFloatModal() {
    modal.setAttribute('aria-hidden', 'false');
    modal.style.display = 'flex';
    // bring focus to content for accessibility
    content.focus({ preventScroll: true });
    // disable page scroll behind modal
    document.documentElement.style.overflow = 'hidden';
  }

  function closeFloatModal() {
    modal.setAttribute('aria-hidden', 'true');
    modal.style.display = 'none';
    document.documentElement.style.overflow = '';
  }

  function setFloatResult(type) {
    let text = '';
    if (type === 'low') text = 'Your hair floated → Low Porosity';
    else if (type === 'normal') text = 'Your hair hovered → Normal Porosity';
    else if (type === 'high') text = 'Your hair sank → High Porosity';

    // update your result card elements if you have them
    const resultTitle = document.getElementById('resultTitle');
    const resultDesc = document.getElementById('resultDesc');
    const resultCard = document.getElementById('resultCard');
    const resultChip = document.getElementById('resultChip');

    if (resultTitle) resultTitle.textContent = (type === 'low') ? 'Low porosity' : (type === 'normal') ? 'Normal porosity' : 'High porosity';
    if (resultDesc) resultDesc.textContent = text;
    if (resultCard) resultCard.style.display = '';
    // update planner tabs (use your existing function)
    if (typeof updatePlannerTabs === 'function') updatePlannerTabs(type, false);

    // If you have a small custom result panel with id="result-panel" (from earlier snippet), update that too:
    const resultPanel = document.getElementById('result-panel');
    if (resultPanel) {
      resultPanel.innerHTML = `<h2>Your Result</h2><p>${text}</p>`;
    }

    closeFloatModal();
  }

  // attach listeners
  backdrop?.addEventListener('click', closeFloatModal);
  btnClose?.addEventListener('click', closeFloatModal);

  btnLow?.addEventListener('click', function(e){ e.preventDefault(); setFloatResult('low'); });
  btnNormal?.addEventListener('click', function(e){ e.preventDefault(); setFloatResult('normal'); });
  btnHigh?.addEventListener('click', function(e){ e.preventDefault(); setFloatResult('high'); });

  // Expose openFloatModal globally so other code can call it:
  window.openFloatModal = openFloatModal;
  window.closeFloatModal = closeFloatModal;
  window.setFloatResult = setFloatResult;

  })();
});

