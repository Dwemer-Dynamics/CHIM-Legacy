#pragma once

#include <atomic>
#include <cstdint>
#include <memory>

namespace DialogueHold {
    // A deliberate request inside one menu must not bypass a later conversation.
    inline std::atomic_uint64_t menuSession{1};
    inline std::atomic_uint64_t playerRequest{1};
    inline std::atomic_uint64_t cellGeneration{1};

    struct Reply;

    struct Intent {
        std::uint64_t request = 0;
        std::uint64_t cell = 0;
        std::uint64_t allowedMenu = 0;
        std::uint32_t speaker = 0;
        bool automatic = true;
        std::uint32_t originCell = 0;
        std::shared_ptr<Reply> reply;
    };

    inline bool ShouldHold(const Intent& intent, bool safety, bool inScene, bool menuSpeaker,
                           std::uint64_t session, bool closingDialogue = false) {
        return safety && (closingDialogue || (intent.automatic && inScene) ||
                          (menuSpeaker && intent.allowedMenu != session));
    }
}
