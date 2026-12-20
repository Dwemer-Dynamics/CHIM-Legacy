(function () {
    'use strict';

    var root = document.getElementById('chim-confirmation');
    var title = document.getElementById('confirmation-title');
    var message = document.getElementById('confirmation-message');
    var cancelButton = document.getElementById('confirmation-cancel');
    var acceptButton = document.getElementById('confirmation-accept');
    var closeButton = document.getElementById('confirmation-close');
    var deleteButton = document.getElementById('confirmation-delete');
    var recovery = null;
    var confirmingDelete = false;
    var resolved = false;

    function send(command) {
        if (typeof window.chimConfirmationCommand === 'function') {
            window.chimConfirmationCommand(command);
        } else {
            console.log('[CHIM Confirmation] bridge unavailable:', command);
        }
    }

    function hideLocal() {
        if (root) {
            root.classList.add('hidden');
        }
    }

    function choose(command) {
        if (resolved) {
            return;
        }
        resolved = true;
        hideLocal();
        if (recovery) {
            var action = 'later';
            if (command === 'accept') action = confirmingDelete ? 'delete' : 'keep';
            send(action + '|' + recovery.id);
        } else {
            send(command);
        }
    }

    window.showChimConfirmation = function (jsonPayload) {
        var payload = {};
        try {
            payload = JSON.parse(jsonPayload || '{}');
        } catch (error) {
            console.warn('[CHIM Confirmation] invalid payload:', error);
        }

        resolved = false;
        recovery = payload.rollback ? payload : null;
        confirmingDelete = false;
        deleteButton.hidden = !recovery;
        acceptButton.removeAttribute('data-danger');
        title.textContent = payload.title || 'Confirm Action';
        message.textContent = payload.message || '';
        cancelButton.textContent = payload.cancelLabel || 'Cancel';
        acceptButton.textContent = payload.acceptLabel || 'Accept';

        root.classList.remove('hidden');
        if (recovery) {
            cancelButton.focus();
        } else {
            window.setTimeout(function () {
                if (!recovery && !resolved) acceptButton.focus();
            }, 0);
        }
    };

    deleteButton.addEventListener('click', function () {
        if (!recovery || resolved || confirmingDelete) return;
        confirmingDelete = true;
        title.textContent = 'Delete recovery copy?';
        message.textContent = 'This permanently deletes the separate copy of your later CHIM history. Your current playthrough stays unchanged.';
        deleteButton.hidden = true;
        cancelButton.textContent = 'Go Back';
        acceptButton.textContent = 'Delete Copy';
        acceptButton.setAttribute('data-danger', '');
        cancelButton.focus();
    });

    cancelButton.addEventListener('click', function () {
        if (confirmingDelete) {
            window.showChimConfirmation(JSON.stringify(recovery));
            return;
        }
        choose('cancel');
    });

    closeButton.addEventListener('click', function () {
        choose('close');
    });

    acceptButton.addEventListener('click', function () {
        choose('accept');
    });

    window.onChimRecoveryKey = function (requestId, command) {
        if (!recovery || recovery.id !== requestId || resolved || root.classList.contains('hidden')) {
            return;
        }
        if (command === 'escape') {
            choose('escape');
            return;
        }

        var buttons = [closeButton, cancelButton];
        if (!deleteButton.hidden) buttons.push(deleteButton);
        buttons.push(acceptButton);
        var focused = buttons.indexOf(document.activeElement);
        if (command === 'enter') {
            (focused === -1 ? cancelButton : buttons[focused]).click();
        } else if (command === 'next' || command === 'previous') {
            var direction = command === 'next' ? 1 : -1;
            var start = focused === -1 ? buttons.indexOf(cancelButton) : focused;
            buttons[(start + direction + buttons.length) % buttons.length].focus();
        }
    };

    function preventDuplicateRecoveryKey(event) {
        if (recovery && recovery.nativeKeyboard && !root.classList.contains('hidden') &&
            (event.key === 'Tab' || event.key === 'Enter' || event.key === 'Escape')) {
            event.preventDefault();
            return true;
        }
        return false;
    }

    window.addEventListener('keydown', function (event) {
        if (root.classList.contains('hidden') || preventDuplicateRecoveryKey(event)) {
            return;
        }
        if (recovery && (event.key === 'Tab' || event.key === 'Enter')) {
            event.preventDefault();
            if (!event.repeat) {
                var command = 'enter';
                if (event.key === 'Tab') command = event.shiftKey ? 'previous' : 'next';
                window.onChimRecoveryKey(recovery.id, command);
            }
            return;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            choose('escape');
        }
    });
    window.addEventListener('keyup', preventDuplicateRecoveryKey);

    function notifyReady() {
        send('dom_ready');
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', notifyReady, { once: true });
    } else {
        notifyReady();
    }

    // Prisma listener injection timing differs between builds. Repeat readiness
    // briefly so a listener registered after DOMContentLoaded still sees it.
    window.setTimeout(notifyReady, 0);
    window.setTimeout(notifyReady, 100);
    window.setTimeout(notifyReady, 500);
})();
