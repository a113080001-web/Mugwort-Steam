'use strict';

/**
 * よもぎ蒸しサロン BOM（ボム）共通スクリプト（バニラJavaScript）
 * - モバイル版ヘッダーハンバーガーメニュー開閉
 * - FAQアコーディオン（WAI-ARIA準拠）
 * - 簡易予約フォーム（バリデーション・URLメニュー連動・確認画面・二重送信防止）
 * - プライバシーポリシーモーダル
 * - モバイル追従CTAの表示制御
 */
document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initFaqAccordion();
  initPrivacyModal();
  initReservationForm();
  initFloatingCtaVisibility();
});

/* ==========================================================================
   1. モバイルヘッダーナビゲーション（ハンバーガーメニュー）
   ========================================================================== */
function initMobileNav() {
  const toggleBtn = document.getElementById('nav-toggle');
  const nav = document.getElementById('site-nav');
  const backdrop = document.getElementById('nav-backdrop');

  if (!toggleBtn || !nav) return;

  const setMenuState = (isOpen) => {
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    toggleBtn.setAttribute('aria-label', isOpen ? 'メニューを閉じる' : 'メニューを開く');
    nav.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('nav-open', isOpen);
    if (backdrop) {
      backdrop.classList.toggle('is-open', isOpen);
    }
  };

  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    setMenuState(!isExpanded);
  });

  if (backdrop) {
    backdrop.addEventListener('click', () => setMenuState(false));
  }

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuState(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setMenuState(false);
      toggleBtn.focus();
    }
  });

  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const handleViewportChange = (e) => {
    if (e.matches) {
      setMenuState(false);
    }
  };

  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', handleViewportChange);
  }
}

/* ==========================================================================
   2. FAQ アコーディオン
   ========================================================================== */
function initFaqAccordion() {
  const triggers = document.querySelectorAll('.faq-trigger');
  if (!triggers.length) return;

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!isExpanded));
      panel.hidden = isExpanded;
    });
  });
}

/* ==========================================================================
   3. プライバシーポリシーモーダル
   ========================================================================== */
function initPrivacyModal() {
  const modal = document.getElementById('privacy-modal');
  const openButtons = document.querySelectorAll('[data-open-privacy]');
  const closeButtons = document.querySelectorAll('[data-close-privacy]');

  if (!modal || !openButtons.length) return;

  let lastFocusedElement = null;

  const openModal = () => {
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  };

  openButtons.forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  closeButtons.forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });
}

/* ==========================================================================
   4. 簡易予約フォーム（バリデーション・確認・完了遷移）
   ========================================================================== */
function initReservationForm() {
  const form = document.getElementById('reservation-form');
  if (!form) return;

  const stepInput = document.getElementById('form-step-input');
  const stepConfirm = document.getElementById('form-step-confirm');
  const stepComplete = document.getElementById('form-step-complete');
  const confirmList = document.getElementById('confirm-summary-list');

  const nameInput = document.getElementById('res-name');
  const contactInput = document.getElementById('res-contact');
  const menuSelect = document.getElementById('res-menu');
  const optionSelect = document.getElementById('res-option');
  const date1Input = document.getElementById('res-date-1');
  const time1Select = document.getElementById('res-time-1');
  const date2Input = document.getElementById('res-date-2');
  const time2Select = document.getElementById('res-time-2');
  const notesInput = document.getElementById('res-notes');
  const privacyCheckbox = document.getElementById('res-privacy');
  const honeypotInput = document.getElementById('res-website');

  const toConfirmBtn = document.getElementById('btn-to-confirm');
  const backToInputBtn = document.getElementById('btn-back-to-input');
  const finalSubmitBtn = document.getElementById('btn-final-submit');
  const resetFormBtn = document.getElementById('btn-reset-form');

  // 日付入力の最小値を本日に設定
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const minDateStr = `${yyyy}-${mm}-${dd}`;
  if (date1Input) date1Input.min = minDateStr;
  if (date2Input) date2Input.min = minDateStr;

  // URLパラメータ (?menu=trial|regular|pair|ticket) によるメニュー自動選択
  const params = new URLSearchParams(window.location.search);
  const preselectedMenu = params.get('menu');
  if (preselectedMenu && menuSelect) {
    const hasOption = Array.from(menuSelect.options).some((opt) => opt.value === preselectedMenu);
    if (hasOption) {
      menuSelect.value = preselectedMenu;
    }
  }

  let isSubmitting = false;

  const setFieldError = (field, errorId, message) => {
    const errorEl = document.getElementById(errorId);
    if (field) {
      field.classList.toggle('is-invalid', Boolean(message));
      field.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (errorEl) {
      errorEl.textContent = message || '';
    }
  };

  const validateContactValue = (val) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digitsOnly = val.replace(/[-\s()]/g, '');
    const jpPhoneRegex = /^0\d{9,10}$/;
    return emailRegex.test(val) || jpPhoneRegex.test(digitsOnly);
  };

  const validateForm = () => {
    let valid = true;
    let firstInvalidField = null;

    const markInvalid = (field, errorId, message) => {
      setFieldError(field, errorId, message);
      if (!firstInvalidField && field) {
        firstInvalidField = field;
      }
      valid = false;
    };

    // お名前
    const nameVal = nameInput.value.trim();
    if (!nameVal) {
      markInvalid(nameInput, 'err-name', 'お名前をご入力ください。');
    } else if (nameVal.length > 50) {
      markInvalid(nameInput, 'err-name', 'お名前は50文字以内でご入力ください。');
    } else {
      setFieldError(nameInput, 'err-name', '');
    }

    // ご連絡先
    const contactVal = contactInput.value.trim();
    if (!contactVal) {
      markInvalid(contactInput, 'err-contact', 'メールアドレスまたは電話番号をご入力ください。');
    } else if (!validateContactValue(contactVal)) {
      markInvalid(contactInput, 'err-contact', '有効なメールアドレス、または10〜11桁の電話番号をご入力ください。');
    } else {
      setFieldError(contactInput, 'err-contact', '');
    }

    // ご希望メニュー
    if (!menuSelect.value) {
      markInvalid(menuSelect, 'err-menu', 'ご希望メニューをお選びください。');
    } else {
      setFieldError(menuSelect, 'err-menu', '');
    }

    // 第1希望日時
    if (!date1Input.value || !time1Select.value) {
      markInvalid(
        !date1Input.value ? date1Input : time1Select,
        'err-datetime1',
        '第1希望の日付と時間帯を両方ご選択ください。'
      );
      if (date1Input) date1Input.classList.toggle('is-invalid', !date1Input.value);
      if (time1Select) time1Select.classList.toggle('is-invalid', !time1Select.value);
    } else {
      setFieldError(date1Input, 'err-datetime1', '');
      time1Select.classList.remove('is-invalid');
      time1Select.setAttribute('aria-invalid', 'false');
    }

    // 第2希望日時（片方だけ入力された場合の確認）
    const hasDate2 = Boolean(date2Input.value);
    const hasTime2 = Boolean(time2Select.value);
    if (hasDate2 !== hasTime2) {
      markInvalid(
        !hasDate2 ? date2Input : time2Select,
        'err-datetime2',
        '第2希望を指定する場合は、日付と時間帯の両方をご選択ください。'
      );
    } else {
      setFieldError(date2Input, 'err-datetime2', '');
      time2Select.classList.remove('is-invalid');
    }

    // 備考
    if (notesInput.value.length > 500) {
      markInvalid(notesInput, 'err-notes', '備考は500文字以内でご入力ください。');
    } else {
      setFieldError(notesInput, 'err-notes', '');
    }

    // 個人情報同意
    if (!privacyCheckbox.checked) {
      markInvalid(privacyCheckbox, 'err-privacy', '個人情報の取り扱いに同意いただく必要があります。');
    } else {
      setFieldError(privacyCheckbox, 'err-privacy', '');
    }

    if (firstInvalidField) {
      firstInvalidField.focus();
    }

    return valid;
  };

  const getSelectedText = (selectEl) => {
    const selected = selectEl.options[selectEl.selectedIndex];
    return selected ? selected.textContent : '';
  };

  const buildConfirmSummary = () => {
    if (!confirmList) return;
    confirmList.innerHTML = '';

    const secondChoice =
      date2Input.value && time2Select.value
        ? `${date2Input.value} ${getSelectedText(time2Select)}`
        : '指定なし';

    const rows = [
      { label: 'お名前', value: nameInput.value.trim() },
      { label: 'ご連絡先', value: contactInput.value.trim() },
      { label: 'ご希望メニュー', value: getSelectedText(menuSelect) },
      { label: 'ご希望オプション', value: getSelectedText(optionSelect) },
      { label: '第1希望日時', value: `${date1Input.value} ${getSelectedText(time1Select)}` },
      { label: '第2希望日時', value: secondChoice },
      { label: '備考・お悩み・ご質問', value: notesInput.value.trim() || 'なし' }
    ];

    rows.forEach((row) => {
      const item = document.createElement('div');
      item.className = 'confirm-list__item';

      const dt = document.createElement('dt');
      dt.className = 'confirm-list__dt';
      dt.textContent = row.label;

      const dd = document.createElement('dd');
      dd.className = 'confirm-list__dd';
      dd.textContent = row.value;

      item.appendChild(dt);
      item.appendChild(dd);
      confirmList.appendChild(item);
    });
  };

  const showStep = (step) => {
    stepInput.hidden = step !== 'input';
    stepConfirm.hidden = step !== 'confirm';
    stepComplete.hidden = step !== 'complete';
  };

  if (toConfirmBtn) {
    toConfirmBtn.addEventListener('click', () => {
      if (!validateForm()) return;
      buildConfirmSummary();
      showStep('confirm');
      stepConfirm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (backToInputBtn) {
    backToInputBtn.addEventListener('click', () => {
      showStep('input');
      stepInput.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    // ハニーポット検知時は静かに完了表示へ遷移（ボット対策）
    if (honeypotInput && honeypotInput.value.trim() !== '') {
      showStep('complete');
      return;
    }

    if (!validateForm()) {
      showStep('input');
      return;
    }

    isSubmitting = true;
    if (finalSubmitBtn) {
      finalSubmitBtn.disabled = true;
      finalSubmitBtn.textContent = '送信中...';
    }
    if (backToInputBtn) {
      backToInputBtn.disabled = true;
    }

    // 静的HTML構成での送信完了シミュレーション（バックエンド接続時にfetchへ差し替え可能）
    window.setTimeout(() => {
      isSubmitting = false;
      if (finalSubmitBtn) {
        finalSubmitBtn.disabled = false;
        finalSubmitBtn.textContent = 'この内容で仮予約を送信する';
      }
      if (backToInputBtn) {
        backToInputBtn.disabled = false;
      }
      showStep('complete');
      stepComplete.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 550);
  });

  if (resetFormBtn) {
    resetFormBtn.addEventListener('click', () => {
      form.reset();
      showStep('input');
      stepInput.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

/* ==========================================================================
   5. モバイル追従CTAバーの表示制御（予約フォーム表示中は控えめに非表示）
   ========================================================================== */
function initFloatingCtaVisibility() {
  const floatingCta = document.querySelector('.floating-cta');
  const reservationSection = document.getElementById('reservation');

  if (!floatingCta || !reservationSection || typeof IntersectionObserver !== 'function') {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        floatingCta.style.display = entry.isIntersecting ? 'none' : '';
      });
    },
    { threshold: 0.15 }
  );

  observer.observe(reservationSection);
}
