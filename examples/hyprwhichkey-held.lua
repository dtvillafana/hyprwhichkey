-- Load once from hyprland.lua. A short Super press leaves the overlay alone.
-- Keep modifier changes on the same ordered IPC stream as submap events.
local held_modifiers
local function update_modifier(key, value)
    if not held_modifiers then
        return
    end
    held_modifiers[key] = value
    -- Combine left and right keys using Hyprland's modifier bits.
    local mask = 0
    for _, bit in pairs(held_modifiers) do
        mask = mask | bit
    end
    hl.dispatch(hl.dsp.event("hyprwhichkey:mods:" .. mask))
end

for _, side in ipairs({ "L", "R" }) do
    hl.bind("Super_" .. side, function()
        held_modifiers = {}
        hl.dispatch(hl.dsp.event("hyprwhichkey:show-held"))
    end, { description = "Show keyboard shortcuts", long_press = true, non_consuming = true })
    hl.bind("Super_" .. side, function()
        held_modifiers = nil
        hl.dispatch(hl.dsp.event("hyprwhichkey:hide-held"))
    end, {
        description = "Hide keyboard shortcuts",
        release = true,
        ignore_mods = true,
        non_consuming = true,
        transparent = true,
        submap_universal = true,
    })

    for name, bit in pairs({ Shift = 1, Control = 4, Alt = 8 }) do
        local key = name .. "_" .. side
        hl.bind(key, function()
            update_modifier(key, bit)
        end, { ignore_mods = true, non_consuming = true, transparent = true })
        hl.bind(key, function()
            update_modifier(key, nil)
        end, { release = true, ignore_mods = true, non_consuming = true, transparent = true })
    end
end
