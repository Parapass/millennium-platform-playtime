local millennium = require("millennium")

return {
    on_load = function()
        millennium.ready()
    end,
    on_unload = function() end,
}
