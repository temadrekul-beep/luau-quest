--!nolint
-- Luau Quest: a small simulated Roblox world so lesson code can run outside Roblox.
-- It only covers what the lessons need. Time is simulated: task.wait() does not
-- really sleep, it jumps a virtual clock forward, so a 60-second game runs instantly.

local realPrint = print
local MARK = "\2"
local NIL = {} -- sentinel for properties whose default is nil

local function emit(kind, s)
	s = tostring(s):gsub("\r", ""):gsub("\n", "\3")
	realPrint(MARK .. kind .. ":" .. s)
end

-- World recording (used by the 3D playground). When the harness sets __RECORD = true
-- before this file runs, every instance creation, property change, reparent and print is
-- written out as a timestamped JSON array: "\2R:[t,kind,...]".
local REC = __RECORD == true
local encodeValue -- assigned once Vector3/Color3/Instance exist
local Sched -- forward declared (scheduler below)
local function jsonStr(s)
	return '"' .. s:gsub('[%c"\\]', function(c)
		if c == '"' then
			return '\\"'
		elseif c == "\\" then
			return "\\\\"
		elseif c == "\n" then
			return "\\n"
		elseif c == "\t" then
			return "\\t"
		end
		return string.format("\\u%04x", string.byte(c))
	end) .. '"'
end
local function rec(kind, ...)
	if not REC then
		return
	end
	local parts = { string.format("%.4f", Sched and Sched.clock or 0), jsonStr(kind) }
	for i = 1, select("#", ...) do
		parts[#parts + 1] = encodeValue((select(i, ...)))
	end
	realPrint(MARK .. "R:[" .. table.concat(parts, ",") .. "]")
end

---------------------------------------------------------------------------
-- print / warn / typeof
---------------------------------------------------------------------------
__printed = {}

local function fmt(...)
	local n = select("#", ...)
	local parts = table.create(n)
	for i = 1, n do
		parts[i] = tostring((select(i, ...)))
	end
	return table.concat(parts, " ")
end

print = function(...)
	local s = fmt(...)
	table.insert(__printed, s)
	if REC then
		rec("O", "print", s)
	else
		realPrint(s)
	end
end

warn = function(...)
	local s = fmt(...)
	table.insert(__printed, s)
	if REC then
		rec("O", "warn", s)
	else
		emit("W", s)
	end
end

getfenv(0) -- marks the global env as modified so Luau stops inlining builtins like typeof
local rawtypeof = typeof
typeof = function(v)
	if type(v) == "table" then
		local mt = getmetatable(v)
		if type(mt) == "table" and rawget(mt, "__type") then
			return rawget(mt, "__type")
		end
	end
	return rawtypeof(v)
end

---------------------------------------------------------------------------
-- Scheduler (virtual time)
---------------------------------------------------------------------------
Sched = { clock = 0, queue = {}, seq = 0, limit = 60, failed = nil, timedOut = false }
__Sched = Sched
-- Deterministic randomness, so the playground can re-run a script and get the same world.
math.randomseed(1234)

local function enqueue(co, at, args)
	Sched.seq += 1
	table.insert(Sched.queue, { co = co, at = at, seq = Sched.seq, args = args })
end

local function resume(co, ...)
	if Sched.failed then
		return
	end
	local ok, err = coroutine.resume(co, ...)
	if not ok and not Sched.failed then
		if REC then
			-- Like Roblox: an error stops only that thread; the game keeps running.
			rec("O", "error", tostring(err))
		else
			Sched.failed = err
		end
	end
end

local function toThread(f)
	if type(f) == "thread" then
		return f
	end
	if type(f) ~= "function" then
		error("invalid argument #1 to 'spawn' (function expected, got " .. typeof(f) .. ")", 3)
	end
	return coroutine.create(function(...)
		return f(...)
	end)
end

task = {}
function task.spawn(f, ...)
	local co = toThread(f)
	resume(co, ...)
	return co
end
function task.defer(f, ...)
	local co = toThread(f)
	enqueue(co, Sched.clock, table.pack(...))
	return co
end
function task.delay(t, f, ...)
	local co = toThread(f)
	enqueue(co, Sched.clock + (tonumber(t) or 0), table.pack(...))
	return co
end
function task.wait(t)
	t = math.max(tonumber(t) or 0, 1 / 60)
	local start = Sched.clock
	enqueue(coroutine.running(), Sched.clock + t, nil)
	coroutine.yield()
	return Sched.clock - start
end
function task.cancel(co)
	for i = #Sched.queue, 1, -1 do
		if Sched.queue[i].co == co then
			table.remove(Sched.queue, i)
		end
	end
end
wait = task.wait
spawn = function(f)
	task.defer(f)
end
delay = task.delay
time = function()
	return Sched.clock
end
local startTick = os.time()
tick = function()
	return startTick + Sched.clock
end
__clock = function()
	return Sched.clock
end

local function runScheduler(stopWhen)
	while not Sched.failed and #Sched.queue > 0 do
		if stopWhen and stopWhen() then
			break
		end
		local bi = 1
		for i = 2, #Sched.queue do
			local e, b = Sched.queue[i], Sched.queue[bi]
			if e.at < b.at or (e.at == b.at and e.seq < b.seq) then
				bi = i
			end
		end
		local e = table.remove(Sched.queue, bi)
		if e.at > Sched.limit then
			Sched.timedOut = true
			break
		end
		Sched.clock = math.max(Sched.clock, e.at)
		if coroutine.status(e.co) == "suspended" then
			if e.args then
				resume(e.co, table.unpack(e.args, 1, e.args.n))
			else
				resume(e.co)
			end
		end
	end
end

---------------------------------------------------------------------------
-- Signals (events)
---------------------------------------------------------------------------
local Connection = { __type = "RBXScriptConnection" }
Connection.__index = Connection
function Connection:Disconnect()
	if not self.Connected then
		return
	end
	self.Connected = false
	local list = self._signal._handlers
	for i, c in list do
		if c == self then
			table.remove(list, i)
			break
		end
	end
end

local Signal = { __type = "RBXScriptSignal" }
Signal.__index = Signal
Signal.__tostring = function(s)
	return "Signal " .. s._name
end
local function newSignal(name, onFirstConnect)
	return setmetatable({ _handlers = {}, _name = name, _onFirst = onFirstConnect }, Signal)
end
function Signal:Connect(fn)
	if type(fn) ~= "function" then
		error("Attempt to connect failed: Passed value is not a function", 2)
	end
	local c = setmetatable({ Connected = true, _signal = self, _fn = fn }, Connection)
	table.insert(self._handlers, c)
	if self._onFirst then
		local f = self._onFirst
		self._onFirst = nil
		f()
	end
	return c
end
function Signal:Once(fn)
	local c
	c = self:Connect(function(...)
		c:Disconnect()
		fn(...)
	end)
	return c
end
function Signal:Wait()
	local co = coroutine.running()
	self:Once(function(...)
		task.spawn(co, ...)
	end)
	return coroutine.yield()
end
function Signal:Fire(...)
	for _, c in table.clone(self._handlers) do
		if c.Connected then
			task.spawn(c._fn, ...)
		end
	end
end

---------------------------------------------------------------------------
-- Enum
---------------------------------------------------------------------------
local KnownEnums = {
	Material = { "Plastic", "SmoothPlastic", "Neon", "Wood", "WoodPlanks", "Marble", "Slate", "Concrete", "Granite",
		"Brick", "Pebble", "Cobblestone", "CorrodedMetal", "DiamondPlate", "Foil", "Metal", "Grass", "Sand", "Fabric",
		"Ice", "Glass", "ForceField", "Rock", "Snow", "Basalt", "Asphalt", "LeafyGrass", "Mud", "Salt", "Limestone",
		"Pavement", "Cardboard", "Carpet", "Leather", "Plaster", "Rubber", "ClayRoofTiles", "RoofShingles" },
	PartType = { "Ball", "Block", "Cylinder", "Wedge", "CornerWedge" },
	EasingStyle = { "Linear", "Sine", "Back", "Quad", "Quart", "Quint", "Bounce", "Elastic", "Exponential", "Circular", "Cubic" },
	EasingDirection = { "In", "Out", "InOut" },
	PlaybackState = { "Begin", "Delayed", "Playing", "Paused", "Completed", "Cancelled" },
	KeyCode = nil, -- permissive
}
local EnumItemMT = {
	__type = "EnumItem",
	__tostring = function(s)
		return "Enum." .. s.EnumType .. "." .. s.Name
	end,
}
Enum = setmetatable({}, {
	__index = function(t, enumName)
		local known = KnownEnums[enumName]
		local set = nil
		if known then
			set = {}
			for i, n in known do
				set[n] = i - 1
			end
		end
		local e = setmetatable({}, {
			__type = "Enum",
			__tostring = function()
				return enumName
			end,
			__index = function(et, itemName)
				if set and set[itemName] == nil then
					error(tostring(itemName) .. ' is not a valid member of "Enum.' .. enumName .. '"', 2)
				end
				local it = setmetatable({ Name = itemName, EnumType = enumName, Value = set and set[itemName] or 0 }, EnumItemMT)
				rawset(et, itemName, it)
				return it
			end,
		})
		rawset(t, enumName, e)
		return e
	end,
})

---------------------------------------------------------------------------
-- Vector3 / Color3 / TweenInfo / BrickColor (simple)
---------------------------------------------------------------------------
local function numstr(n)
	if n == math.floor(n) and math.abs(n) < 1e15 then
		return string.format("%d", n)
	end
	return tostring(n)
end

local V3 = { __type = "Vector3" }
local V3Methods = {}
local function v3(x, y, z)
	return setmetatable({ _x = x, _y = y, _z = z }, V3)
end
Vector3 = {}
function Vector3.new(x, y, z)
	return v3(tonumber(x) or 0, tonumber(y) or 0, tonumber(z) or 0)
end
Vector3.zero = v3(0, 0, 0)
Vector3.one = v3(1, 1, 1)
Vector3.xAxis = v3(1, 0, 0)
Vector3.yAxis = v3(0, 1, 0)
Vector3.zAxis = v3(0, 0, 1)
V3.__index = function(v, k)
	if k == "X" or k == "x" then
		return v._x
	elseif k == "Y" or k == "y" then
		return v._y
	elseif k == "Z" or k == "z" then
		return v._z
	elseif k == "Magnitude" or k == "magnitude" then
		return math.sqrt(v._x ^ 2 + v._y ^ 2 + v._z ^ 2)
	elseif k == "Unit" or k == "unit" then
		local m = math.sqrt(v._x ^ 2 + v._y ^ 2 + v._z ^ 2)
		return v3(v._x / m, v._y / m, v._z / m)
	elseif V3Methods[k] then
		return V3Methods[k]
	end
	error(tostring(k) .. " is not a valid member of Vector3", 2)
end
V3.__newindex = function(v, k)
	error(tostring(k) .. " cannot be assigned to (Vector3 values are read-only - make a new one with Vector3.new)", 2)
end
local function isV3(a)
	return getmetatable(a) == V3
end
V3.__add = function(a, b)
	if not (isV3(a) and isV3(b)) then
		error("attempt to perform arithmetic (add) on " .. typeof(a) .. " and " .. typeof(b), 2)
	end
	return v3(a._x + b._x, a._y + b._y, a._z + b._z)
end
V3.__sub = function(a, b)
	if not (isV3(a) and isV3(b)) then
		error("attempt to perform arithmetic (sub) on " .. typeof(a) .. " and " .. typeof(b), 2)
	end
	return v3(a._x - b._x, a._y - b._y, a._z - b._z)
end
V3.__mul = function(a, b)
	if type(a) == "number" then
		return v3(a * b._x, a * b._y, a * b._z)
	elseif type(b) == "number" then
		return v3(a._x * b, a._y * b, a._z * b)
	elseif isV3(a) and isV3(b) then
		return v3(a._x * b._x, a._y * b._y, a._z * b._z)
	end
	error("attempt to perform arithmetic (mul) on " .. typeof(a) .. " and " .. typeof(b), 2)
end
V3.__div = function(a, b)
	if type(b) == "number" then
		return v3(a._x / b, a._y / b, a._z / b)
	elseif isV3(a) and isV3(b) then
		return v3(a._x / b._x, a._y / b._y, a._z / b._z)
	end
	error("attempt to perform arithmetic (div) on " .. typeof(a) .. " and " .. typeof(b), 2)
end
V3.__unm = function(a)
	return v3(-a._x, -a._y, -a._z)
end
V3.__eq = function(a, b)
	return a._x == b._x and a._y == b._y and a._z == b._z
end
V3.__tostring = function(v)
	return numstr(v._x) .. ", " .. numstr(v._y) .. ", " .. numstr(v._z)
end
function V3Methods.Lerp(a, b, t)
	return a + (b - a) * t
end
function V3Methods.Dot(a, b)
	return a._x * b._x + a._y * b._y + a._z * b._z
end
function V3Methods.Cross(a, b)
	return v3(a._y * b._z - a._z * b._y, a._z * b._x - a._x * b._z, a._x * b._y - a._y * b._x)
end

local C3 = { __type = "Color3" }
local C3Methods = {}
local function c3(r, g, b)
	return setmetatable({ _r = r, _g = g, _b = b }, C3)
end
Color3 = {}
function Color3.new(r, g, b)
	return c3(tonumber(r) or 0, tonumber(g) or 0, tonumber(b) or 0)
end
function Color3.fromRGB(r, g, b)
	return c3((tonumber(r) or 0) / 255, (tonumber(g) or 0) / 255, (tonumber(b) or 0) / 255)
end
C3.__index = function(c, k)
	if k == "R" or k == "r" then
		return c._r
	elseif k == "G" or k == "g" then
		return c._g
	elseif k == "B" or k == "b" then
		return c._b
	elseif C3Methods[k] then
		return C3Methods[k]
	end
	error(tostring(k) .. " is not a valid member of Color3", 2)
end
C3.__newindex = function(_, k)
	error(tostring(k) .. " cannot be assigned to (Color3 values are read-only - make a new one)", 2)
end
C3.__eq = function(a, b)
	local function q(x)
		return math.floor(x * 255 + 0.5)
	end
	return q(a._r) == q(b._r) and q(a._g) == q(b._g) and q(a._b) == q(b._b)
end
C3.__tostring = function(c)
	return tostring(c._r) .. ", " .. tostring(c._g) .. ", " .. tostring(c._b)
end
function C3Methods.Lerp(a, b, t)
	return c3(a._r + (b._r - a._r) * t, a._g + (b._g - a._g) * t, a._b + (b._b - a._b) * t)
end
function C3Methods.ToHex(c)
	return string.format("%02X%02X%02X", math.floor(c._r * 255 + 0.5), math.floor(c._g * 255 + 0.5), math.floor(c._b * 255 + 0.5))
end

local TI = { __type = "TweenInfo" }
TI.__index = TI
TweenInfo = {}
function TweenInfo.new(t, style, dir, repeatCount, reverses, delayTime)
	return setmetatable({
		Time = t or 1,
		EasingStyle = style or Enum.EasingStyle.Quad,
		EasingDirection = dir or Enum.EasingDirection.Out,
		RepeatCount = repeatCount or 0,
		Reverses = reverses or false,
		DelayTime = delayTime or 0,
	}, TI)
end

---------------------------------------------------------------------------
-- Instances
---------------------------------------------------------------------------
local D = setmetatable({}, { __mode = "k" }) -- instance -> private data
local Classes = {}
local InstanceMT = { __type = "Instance" }

local function isInstance(v)
	return type(v) == "table" and D[v] ~= nil
end
__isInstance = isInstance

local function class(name, super, props, extra)
	extra = extra or {}
	local s = super and Classes[super]
	local def = {
		Name = name,
		Super = s,
		Props = {},
		Types = {},
		Events = {},
		Methods = {},
		Setters = {},
		Service = extra.service,
		NotCreatable = extra.notCreatable,
		OnCreate = extra.onCreate or (s and s.OnCreate),
	}
	if s then
		for k, v in s.Props do
			def.Props[k] = v
		end
		for k, v in s.Types do
			def.Types[k] = v
		end
		for k, v in s.Events do
			def.Events[k] = v
		end
		for k, v in s.Methods do
			def.Methods[k] = v
		end
		for k, v in s.Setters do
			def.Setters[k] = v
		end
	end
	for k, v in props or {} do
		def.Props[k] = v
	end
	for k, v in extra.types or {} do
		def.Types[k] = v
	end
	for _, e in extra.events or {} do
		def.Events[e] = true
	end
	for k, f in extra.methods or {} do
		def.Methods[k] = f
	end
	for k, f in extra.setters or {} do
		def.Setters[k] = f
	end
	Classes[name] = def
	return def
end

local function fullName(inst)
	local names = {}
	local cur = inst
	while cur and D[cur] and D[cur].def.Name ~= "DataModel" do
		table.insert(names, 1, D[cur].props.Name)
		cur = D[cur].parent
	end
	return table.concat(names, ".")
end

local function getSignal(d, name)
	local s = d.signals[name]
	if not s then
		local onFirst = d.def.SignalHooks and d.def.SignalHooks[name]
		s = newSignal(name, onFirst and function()
			onFirst(d.self)
		end)
		d.signals[name] = s
	end
	return s
end

local function fire(inst, name, ...)
	local d = D[inst]
	local s = d.signals[name]
	if s then
		s:Fire(...)
	end
end

local function isDescendantOf(a, b)
	local cur = D[a] and D[a].parent
	while cur do
		if cur == b then
			return true
		end
		cur = D[cur].parent
	end
	return false
end

local function setParent(self, newParent)
	local d = D[self]
	if d.locked then
		error(
			"The Parent property of " .. d.props.Name .. " is locked, current parent: NULL, new parent " .. tostring(newParent)
				.. " (it was Destroyed)",
			3
		)
	end
	if newParent ~= nil and not isInstance(newParent) then
		error("Unable to assign property Parent. Instance expected, got " .. typeof(newParent), 3)
	end
	if newParent == self or (newParent and isDescendantOf(newParent, self)) then
		error("Attempt to set parent of " .. fullName(self) .. " to " .. fullName(newParent) .. " would result in circular reference", 3)
	end
	local old = d.parent
	if old == newParent then
		return
	end
	if old then
		local list = D[old].children
		for i, c in list do
			if c == self then
				table.remove(list, i)
				break
			end
		end
		fire(old, "ChildRemoved", self)
	end
	d.parent = newParent
	rec("A", self, newParent)
	if newParent then
		table.insert(D[newParent].children, self)
		fire(newParent, "ChildAdded", self)
	end
	fire(self, "Changed", "Parent")
	fire(self, "__prop_Parent")
end

local function coerce(inst, def, k, v)
	local default = def.Props[k]
	local want = def.Types[k] or typeof(default)
	local got = typeof(v)
	local function bad()
		error(string.format("Unable to assign property %s. %s expected, got %s", k, want, got), 4)
	end
	if want == "Instance" then
		if v == nil or isInstance(v) then
			return v
		end
		bad()
	elseif want == "number" then
		if got == "number" then
			return v
		end
		if got == "string" and tonumber(v) then
			return tonumber(v)
		end
		bad()
	elseif want == "string" then
		if got == "string" then
			return v
		end
		if got == "number" then
			return tostring(v)
		end
		bad()
	elseif want == "EnumItem" then
		if got == "EnumItem" and v.EnumType == default.EnumType then
			return v
		end
		if got == "string" then
			local ok, item = pcall(function()
				return Enum[default.EnumType][v]
			end)
			if ok then
				return item
			end
		end
		error(string.format("Unable to assign property %s. Expected an Enum.%s, got %s", k, default.EnumType, tostring(v)), 4)
	elseif got ~= want then
		bad()
	end
	return v
end

local instanceCount = 0
local function newInstance(className)
	local def = Classes[className]
	local self = setmetatable({}, InstanceMT)
	instanceCount += 1
	local d = { def = def, props = {}, children = {}, parent = nil, signals = {}, attributes = {}, self = self, id = instanceCount }
	for k, v in def.Props do
		d.props[k] = v
	end
	d.props.Name = className
	D[self] = d
	if def.OnCreate then
		def.OnCreate(self)
	end
	rec("N", self, className, d.props)
	return self
end
__newInstance = newInstance

InstanceMT.__tostring = function(self)
	return D[self].props.Name
end

local BaseMethods = {}

InstanceMT.__index = function(self, k)
	local d = D[self]
	if k == "Parent" then
		return d.parent
	elseif k == "ClassName" then
		return d.def.Name
	end
	if d.def.Props[k] ~= nil then
		local v = d.props[k]
		if v == NIL then
			return nil
		end
		return v
	end
	if d.def.Events[k] then
		return getSignal(d, k)
	end
	local m = d.def.Methods[k] or BaseMethods[k]
	if m then
		return m
	end
	for _, c in d.children do
		if D[c].props.Name == k then
			return c
		end
	end
	error(string.format('%s is not a valid member of %s "%s"', tostring(k), d.def.Name, fullName(self)), 2)
end

InstanceMT.__newindex = function(self, k, v)
	local d = D[self]
	if k == "Parent" then
		setParent(self, v)
		return
	end
	if k == "ClassName" then
		error("Unable to assign property ClassName. Property is read only", 2)
	end
	if d.def.Props[k] == nil then
		error(string.format('%s is not a valid member of %s "%s"', tostring(k), d.def.Name, fullName(self)), 2)
	end
	v = coerce(self, d.def, k, v)
	local setter = d.def.Setters[k]
	if setter then
		v = setter(self, v)
	end
	local old = d.props[k]
	local new = v
	if new == nil then
		new = NIL
	end
	d.props[k] = new
	if old ~= new then
		rec("P", self, k, v)
		if d.def.Props.Value ~= nil and k == "Value" and (d.def.Name:sub(-5) == "Value") then
			fire(self, "Changed", v)
		else
			fire(self, "Changed", k)
		end
		fire(self, "__prop_" .. k)
		local after = d.def.After and d.def.After[k]
		if after then
			after(self, v, old)
		end
	end
end

local function method(name, f)
	BaseMethods[name] = function(self, ...)
		if not isInstance(self) then
			error("Expected ':' not '.' calling member function " .. name, 2)
		end
		return f(self, ...)
	end
end

local function isA(inst, className)
	local def = D[inst].def
	if className == "Instance" then
		return true
	end
	while def do
		if def.Name == className then
			return true
		end
		def = def.Super
	end
	return false
end

method("IsA", isA)
method("FindFirstChild", function(self, name, recursive)
	for _, c in D[self].children do
		if D[c].props.Name == name then
			return c
		end
	end
	if recursive then
		for _, c in D[self].children do
			local f = c:FindFirstChild(name, true)
			if f then
				return f
			end
		end
	end
	return nil
end)
method("FindFirstChildOfClass", function(self, cn)
	for _, c in D[self].children do
		if D[c].def.Name == cn then
			return c
		end
	end
	return nil
end)
method("FindFirstChildWhichIsA", function(self, cn, recursive)
	for _, c in D[self].children do
		if isA(c, cn) then
			return c
		end
	end
	if recursive then
		for _, c in D[self].children do
			local f = c:FindFirstChildWhichIsA(cn, true)
			if f then
				return f
			end
		end
	end
	return nil
end)
method("FindFirstAncestor", function(self, name)
	local cur = D[self].parent
	while cur do
		if D[cur].props.Name == name then
			return cur
		end
		cur = D[cur].parent
	end
	return nil
end)
method("FindFirstAncestorWhichIsA", function(self, cn)
	local cur = D[self].parent
	while cur do
		if isA(cur, cn) then
			return cur
		end
		cur = D[cur].parent
	end
	return nil
end)
method("WaitForChild", function(self, name, timeout)
	local waited, warned = 0, false
	while true do
		local c = self:FindFirstChild(name)
		if c then
			return c
		end
		if timeout and waited >= timeout then
			return nil
		end
		if not timeout and waited >= 5 and not warned then
			warned = true
			warn('Infinite yield possible on \'' .. fullName(self) .. ':WaitForChild("' .. tostring(name) .. '")\'')
		end
		waited += task.wait()
	end
end)
method("GetChildren", function(self)
	return table.clone(D[self].children)
end)
method("GetDescendants", function(self)
	local out = {}
	local function walk(i)
		for _, c in D[i].children do
			table.insert(out, c)
			walk(c)
		end
	end
	walk(self)
	return out
end)
method("IsDescendantOf", function(self, other)
	return isDescendantOf(self, other)
end)
method("IsAncestorOf", function(self, other)
	return isDescendantOf(other, self)
end)
method("GetFullName", fullName)
method("Destroy", function(self)
	local d = D[self]
	if d.destroyed then
		return
	end
	fire(self, "Destroying")
	for _, c in table.clone(d.children) do
		c:Destroy()
	end
	setParent(self, nil)
	d.destroyed = true
	d.locked = true
	for _, s in d.signals do
		for _, c in table.clone(s._handlers) do
			c:Disconnect()
		end
	end
end)
method("ClearAllChildren", function(self)
	for _, c in table.clone(D[self].children) do
		c:Destroy()
	end
end)
method("Clone", function(self)
	local d = D[self]
	if d.props.Archivable == false then
		return nil
	end
	local copy = newInstance(d.def.Name)
	local cd = D[copy]
	for k, v in d.props do
		cd.props[k] = v
	end
	for k, v in d.attributes do
		cd.attributes[k] = v
	end
	rec("S", copy, cd.props)
	cd.children = {}
	for _, c in d.children do
		local cc = c:Clone()
		if cc then
			cc.Parent = copy
		end
	end
	return copy
end)
method("GetPropertyChangedSignal", function(self, prop)
	local d = D[self]
	if d.def.Props[prop] == nil and prop ~= "Parent" then
		error(tostring(prop) .. " is not a valid property name.", 2)
	end
	return getSignal(d, "__prop_" .. prop)
end)
method("SetAttribute", function(self, name, value)
	local d = D[self]
	if d.attributes[name] ~= value then
		d.attributes[name] = value
		fire(self, "AttributeChanged", name)
		fire(self, "__attr_" .. name)
	end
end)
method("GetAttribute", function(self, name)
	return D[self].attributes[name]
end)
method("GetAttributes", function(self)
	return table.clone(D[self].attributes)
end)
method("GetAttributeChangedSignal", function(self, name)
	return getSignal(D[self], "__attr_" .. name)
end)

-- Class tree ------------------------------------------------------------
class("Instance", nil, { Name = "Instance", Archivable = true }, {
	events = { "Changed", "ChildAdded", "ChildRemoved", "Destroying", "AttributeChanged" },
})
class("BasePart", "Instance", {
	Size = Vector3.new(4, 1, 2),
	Position = Vector3.new(0, 0, 0),
	Orientation = Vector3.new(0, 0, 0),
	Anchored = false,
	CanCollide = true,
	CanTouch = true,
	CanQuery = true,
	Transparency = 0,
	Reflectance = 0,
	Color = Color3.fromRGB(163, 162, 165),
	Material = Enum.Material.Plastic,
	Locked = false,
	Massless = false,
	CastShadow = true,
}, { notCreatable = true, events = { "Touched", "TouchEnded" } })
class("Part", "BasePart", { Shape = Enum.PartType.Block })
class("WedgePart", "BasePart")
class("TrussPart", "BasePart")
class("SpawnLocation", "Part", { Neutral = true, Duration = 10, Enabled = true })
class("Model", "Instance", { PrimaryPart = NIL }, { types = { PrimaryPart = "Instance" } })
class("Folder", "Instance")
class("Configuration", "Instance")
class("BaseScript", "Instance", { Enabled = true, Disabled = false }, { notCreatable = true })
class("Script", "BaseScript")
class("LocalScript", "BaseScript")
class("ModuleScript", "Instance")
class("ValueBase", "Instance", {}, { notCreatable = true })
class("IntValue", "ValueBase", { Value = 0 }, {
	setters = {
		Value = function(_, v)
			return v >= 0 and math.floor(v) or math.ceil(v)
		end,
	},
})
class("NumberValue", "ValueBase", { Value = 0 })
class("StringValue", "ValueBase", { Value = "" })
class("BoolValue", "ValueBase", { Value = false })
class("ObjectValue", "ValueBase", { Value = NIL }, { types = { Value = "Instance" } })
class("Vector3Value", "ValueBase", { Value = Vector3.new() })
class("Color3Value", "ValueBase", { Value = Color3.new() })
local Humanoid = class("Humanoid", "Instance", {
	Health = 100,
	MaxHealth = 100,
	WalkSpeed = 16,
	JumpPower = 50,
	JumpHeight = 7.2,
	DisplayName = "",
}, {
	events = { "Died", "HealthChanged", "Jumping" },
	methods = {
		TakeDamage = function(self, n)
			if self.Health > 0 then
				self.Health = self.Health - (tonumber(n) or 0)
			end
		end,
	},
	setters = {
		Health = function(self, v)
			return math.clamp(v, 0, self.MaxHealth)
		end,
	},
})
Humanoid.After = {
	Health = function(self, v)
		fire(self, "HealthChanged", v)
		local d = D[self]
		if v <= 0 and not d.died then
			d.died = true
			fire(self, "Died")
		end
	end,
}
class("Player", "Instance", { UserId = 0, DisplayName = "", Character = NIL, AccountAge = 30 }, {
	notCreatable = true,
	types = { Character = "Instance" },
	events = { "CharacterAdded", "CharacterRemoving", "Chatted" },
	methods = {
		Kick = function(self, msg)
			warn("Player " .. D[self].props.Name .. " was kicked: " .. tostring(msg or ""))
			local players = D[self].parent
			if players then
				fire(players, "PlayerRemoving", self)
			end
			self:Destroy()
		end,
		LoadCharacter = function(self)
			__giveCharacter(self)
		end,
	},
})
class("Light", "Instance", { Brightness = 1, Color = Color3.new(1, 1, 1), Enabled = true, Shadows = false }, { notCreatable = true })
class("PointLight", "Light", { Range = 8 })
class("SpotLight", "Light", { Range = 16, Angle = 90 })
class("SurfaceLight", "Light", { Range = 16, Angle = 90 })
class("Fire", "Instance", { Size = 5, Heat = 9, Color = Color3.fromRGB(236, 139, 70), SecondaryColor = Color3.fromRGB(139, 80, 55), Enabled = true })
class("Smoke", "Instance", { Size = 1, Opacity = 0.5, RiseVelocity = 1, Color = Color3.new(1, 1, 1), Enabled = true })
class("Sparkles", "Instance", { SparkleColor = Color3.fromRGB(144, 25, 255), Enabled = true })
class("ParticleEmitter", "Instance", { Rate = 20, Enabled = true, Texture = "rbxasset://textures/particles/sparkles_main.dds" }, {
	methods = {
		Emit = function() end,
	},
})
class("Decal", "Instance", { Texture = "", Transparency = 0 })
class("Texture", "Decal", { StudsPerTileU = 2, StudsPerTileV = 2 })
class("Sound", "Instance", { SoundId = "", Volume = 0.5, Playing = false, Looped = false, PlaybackSpeed = 1, TimePosition = 0 }, {
	events = { "Played", "Ended" },
	methods = {
		Play = function(self)
			self.Playing = true
			fire(self, "Played", self.SoundId)
		end,
		Stop = function(self)
			self.Playing = false
		end,
		Pause = function(self)
			self.Playing = false
		end,
		Resume = function(self)
			self.Playing = true
		end,
	},
})
class("ClickDetector", "Instance", { MaxActivationDistance = 32 }, { events = { "MouseClick", "MouseHoverEnter", "MouseHoverLeave" } })
class("ProximityPrompt", "Instance", {
	ActionText = "Interact",
	ObjectText = "",
	HoldDuration = 0,
	MaxActivationDistance = 10,
	Enabled = true,
}, { events = { "Triggered", "PromptShown", "PromptHidden" } })
class("Attachment", "Instance", { Position = Vector3.new() })
class("Team", "Instance", { TeamColor = NIL, AutoAssignable = true }, { types = { TeamColor = "Instance" } })
class("RemoteEvent", "Instance", {}, { events = { "OnServerEvent", "OnClientEvent" }, methods = {
	FireServer = function(self, ...)
		fire(self, "OnServerEvent", ...)
	end,
	FireClient = function(self, player, ...)
		fire(self, "OnClientEvent", ...)
	end,
	FireAllClients = function(self, ...)
		fire(self, "OnClientEvent", ...)
	end,
} })
class("BindableEvent", "Instance", {}, { events = { "Event" }, methods = {
	Fire = function(self, ...)
		fire(self, "Event", ...)
	end,
} })

class("Tween", "Instance", { PlaybackState = Enum.PlaybackState.Begin }, {
	notCreatable = true,
	events = { "Completed" },
	methods = {
		Play = function(self)
			local d = D[self]
			if d.playing then
				return
			end
			d.playing = true
			self.PlaybackState = Enum.PlaybackState.Playing
			task.spawn(function()
				local inst, info, goals = d.target, d.info, d.goals
				local start = {}
				for k in goals do
					start[k] = inst[k]
				end
				if info.DelayTime > 0 then
					task.wait(info.DelayTime)
				end
				local elapsed = 0
				while elapsed < info.Time and not d.cancelled do
					elapsed += task.wait()
					local a = math.min(elapsed / info.Time, 1)
					for k, goal in goals do
						local s = start[k]
						if type(s) == "number" then
							inst[k] = s + (goal - s) * a
						elseif typeof(s) == "Vector3" or typeof(s) == "Color3" then
							inst[k] = s:Lerp(goal, a)
						end
					end
				end
				if d.cancelled then
					return
				end
				for k, goal in goals do
					inst[k] = goal
				end
				d.playing = false
				self.PlaybackState = Enum.PlaybackState.Completed
				fire(self, "Completed", Enum.PlaybackState.Completed)
			end)
		end,
		Cancel = function(self)
			D[self].cancelled = true
			self.PlaybackState = Enum.PlaybackState.Cancelled
		end,
		Pause = function(self)
			D[self].cancelled = true
			self.PlaybackState = Enum.PlaybackState.Paused
		end,
	},
})

-- Services ----------------------------------------------------------------
class("ServiceProvider", "Instance", {}, { notCreatable = true })
class("DataModel", "ServiceProvider", { PlaceId = 0, JobId = "" }, {
	notCreatable = true,
	methods = {
		GetService = function(self, name)
			local existing = self:FindFirstChildOfClass(name)
			if existing then
				return existing
			end
			local def = Classes[name]
			if not def or not def.Service then
				error("'" .. tostring(name) .. "' is not a valid Service name", 2)
			end
			local s = newInstance(name)
			s.Parent = self
			return s
		end,
	},
})
class("Workspace", "Model", { Gravity = 196.2, CurrentCamera = NIL }, { service = true, types = { CurrentCamera = "Instance" } })
class("Players", "Instance", { MaxPlayers = 10, LocalPlayer = NIL }, {
	service = true,
	types = { LocalPlayer = "Instance" },
	events = { "PlayerAdded", "PlayerRemoving" },
	methods = {
		GetPlayers = function(self)
			local out = {}
			for _, c in D[self].children do
				if isA(c, "Player") then
					table.insert(out, c)
				end
			end
			return out
		end,
		GetPlayerFromCharacter = function(self, character)
			for _, c in D[self].children do
				if isA(c, "Player") and c.Character == character and character ~= nil then
					return c
				end
			end
			return nil
		end,
	},
})
for _, n in { "ReplicatedStorage", "ServerStorage", "ServerScriptService", "StarterGui", "StarterPack", "StarterPlayer",
	"SoundService", "Teams", "Chat" } do
	class(n, "Instance", {}, { service = true })
end
class("Lighting", "Instance", {
	ClockTime = 14,
	Brightness = 2,
	Ambient = Color3.fromRGB(70, 70, 70),
	OutdoorAmbient = Color3.fromRGB(128, 128, 128),
	FogEnd = 100000,
	FogColor = Color3.fromRGB(192, 192, 192),
}, {
	service = true,
	setters = {
		ClockTime = function(_, v)
			return v % 24 -- Roblox wraps the time of day
		end,
	},
})
local RunServiceDef = class("RunService", "Instance", {}, {
	service = true,
	events = { "Heartbeat", "Stepped", "RenderStepped" },
	methods = {
		IsServer = function()
			return true
		end,
		IsClient = function()
			return false
		end,
		IsStudio = function()
			return true
		end,
	},
})
local function startPump(rs)
	local d = D[rs]
	if d.pumping then
		return
	end
	d.pumping = true
	task.defer(function()
		while true do
			local dt = task.wait(1 / 60)
			fire(rs, "Stepped", Sched.clock, dt)
			fire(rs, "Heartbeat", dt)
			fire(rs, "RenderStepped", dt)
		end
	end)
end
RunServiceDef.SignalHooks = { Heartbeat = startPump, Stepped = startPump, RenderStepped = startPump }
class("TweenService", "Instance", {}, {
	service = true,
	methods = {
		Create = function(self, inst, info, goals)
			if not isInstance(inst) then
				error("Unable to cast value to Object", 2)
			end
			if typeof(info) ~= "TweenInfo" then
				error("Unable to cast to TweenInfo - use TweenInfo.new(...)", 2)
			end
			for k in goals do
				local _ = inst[k] -- errors if property does not exist
			end
			local t = newInstance("Tween")
			local d = D[t]
			d.target, d.info, d.goals = inst, info, goals
			return t
		end,
	},
})
class("Debris", "Instance", {}, {
	service = true,
	methods = {
		AddItem = function(self, inst, lifetime)
			task.delay(lifetime or 10, function()
				if not D[inst].destroyed then
					inst:Destroy()
				end
			end)
		end,
	},
})

-- JSON encoding for the recorder. Instances are written as "#<id>".
encodeValue = function(v)
	local t = type(v)
	if v == nil or v == NIL then
		return "null"
	elseif t == "boolean" then
		return tostring(v)
	elseif t == "number" then
		if v ~= v or v == math.huge or v == -math.huge then
			return "0"
		end
		return string.format("%.6g", v)
	elseif t == "string" then
		return jsonStr(v)
	elseif t == "table" then
		local mt = getmetatable(v)
		if mt == V3 then
			return "[" .. encodeValue(v._x) .. "," .. encodeValue(v._y) .. "," .. encodeValue(v._z) .. "]"
		elseif mt == C3 then
			return "[" .. encodeValue(v._r) .. "," .. encodeValue(v._g) .. "," .. encodeValue(v._b) .. "]"
		elseif mt == EnumItemMT then
			return jsonStr(v.Name)
		elseif D[v] then
			return jsonStr("#" .. D[v].id)
		elseif mt == nil then
			local parts = {}
			for k, val in v do
				if type(k) == "string" then
					parts[#parts + 1] = jsonStr(k) .. ":" .. encodeValue(val)
				end
			end
			return "{" .. table.concat(parts, ",") .. "}"
		end
	end
	return "null"
end

Instance = {}
function Instance.new(className, parent)
	local def = Classes[className]
	if not def or def.Service or def.NotCreatable then
		error('Unable to create an Instance of type "' .. tostring(className) .. '"', 2)
	end
	local inst = newInstance(className)
	if parent ~= nil then
		inst.Parent = parent
	end
	return inst
end

---------------------------------------------------------------------------
-- The world
---------------------------------------------------------------------------
game = newInstance("DataModel")
D[game].props.Name = "Game"
workspace = game:GetService("Workspace")
Workspace = workspace
for _, s in { "Players", "Lighting", "ReplicatedStorage", "ServerStorage", "ServerScriptService", "StarterGui",
	"StarterPack", "SoundService" } do
	game:GetService(s)
end
do
	local base = Instance.new("Part")
	base.Name = "Baseplate"
	base.Size = Vector3.new(512, 20, 512)
	base.Position = Vector3.new(0, -10, 0)
	base.Anchored = true
	base.Locked = true
	base.Color = Color3.fromRGB(91, 91, 91)
	base.Parent = workspace
end
script = Instance.new("Script")
script.Parent = game:GetService("ServerScriptService")

---------------------------------------------------------------------------
-- Helpers for lesson checks (names start with __ so learners never clash)
---------------------------------------------------------------------------
function __check(cond, msg)
	if not cond then
		error("@@CHECK@@" .. tostring(msg), 0)
	end
end
function __out()
	return table.concat(__printed, "\n")
end
function __outHas(s)
	return string.find(string.lower(__out()), string.lower(tostring(s)), 1, true) ~= nil
end
function __lines()
	return __printed
end

function __makeCharacter(name)
	local char = Instance.new("Model")
	char.Name = name or "Noob"
	local root = Instance.new("Part")
	root.Name = "HumanoidRootPart"
	root.Size = Vector3.new(2, 2, 1)
	root.Position = Vector3.new(0, 3, 0)
	root.Parent = char
	local head = Instance.new("Part")
	head.Name = "Head"
	head.Size = Vector3.new(2, 1, 1)
	head.Position = Vector3.new(0, 4.5, 0)
	head.Parent = char
	local leg = Instance.new("Part")
	leg.Name = "Left Leg"
	leg.Size = Vector3.new(1, 2, 1)
	leg.Position = Vector3.new(-0.5, 1, 0)
	leg.Parent = char
	local hum = Instance.new("Humanoid")
	hum.Parent = char
	char.PrimaryPart = root
	char.Parent = workspace
	return char
end

function __giveCharacter(player)
	local old = player.Character
	if old then
		fire(player, "CharacterRemoving", old)
		old:Destroy()
	end
	local char = __makeCharacter(D[player].props.Name)
	player.Character = char
	rec("C", player, char)
	fire(player, "CharacterAdded", char)
	return char
end

local nextUserId = 1000
function __addPlayer(name, noCharacter)
	local p = newInstance("Player")
	D[p].props.Name = name or "Player1"
	D[p].props.DisplayName = name or "Player1"
	nextUserId += 1
	D[p].props.UserId = nextUserId
	local players = game:GetService("Players")
	p.Parent = players
	fire(players, "PlayerAdded", p)
	if not noCharacter then
		__giveCharacter(p)
	end
	return p
end

function __byId(id)
	for inst, d in D do
		if d.id == id then
			return inst, d.destroyed
		end
	end
	return nil
end

function __touch(part, other)
	fire(part, "Touched", other)
end
function __click(clickDetector, player)
	fire(clickDetector, "MouseClick", player)
end
function __trigger(prompt, player)
	fire(prompt, "Triggered", player)
end
function __fire(inst, eventName, ...)
	fire(inst, eventName, ...)
end

-- The harness (appended by runner.py) uses these.
__emit = emit
__resume = resume
__runScheduler = runScheduler
