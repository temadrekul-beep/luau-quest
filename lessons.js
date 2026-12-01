/* Luau Quest course content.

Each unit has lessons; each lesson is a list of steps. Step types:
  info  { title, body, code?, run?, setup?, after? }          explanation card (run: adds a "Run it" button)
  quiz  { q, code?, options: [...], answer: index, explain? } multiple choice
  fill  { q, code: "has ___ blanks", bank: [...], answers: [...], explain? }  tap tiles into blanks
  order { q, lines: [...correct order], extra?: [...distractors], explain? } tap lines into order
  code  { title, task, starter, check?, watch?, setup?, hints?, solution, success? }  real Luau challenge

Code challenges run in a simulated Roblox world (see luau/prelude.luau).
  setup  runs before the learner's code (e.g. builds parts, sets script.Parent).
  check  is appended to the learner's code, so it can see their local variables.
         Use __check(condition, "message shown when it fails").
  watch  runs alongside the learner's code (globals only) - use it for events and
         forever-loops: fire events with __touch / __click / __addPlayer, then task.wait() and __check.
  Helpers: __lines() printed lines, __outHas("text"), __source (learner's code as text), __clock() game time.
Indent code with 4 spaces; it is converted to tabs when loaded.
*/

const COURSE = {
  units: [
    // =====================================================================
    {
      title: "Hello, Luau",
      description: "Print messages, read errors, store values",
      color: "#58cc02", colorDark: "#58a700",
      lessons: [
        {
          id: "u1l1", title: "Say hello", blurb: "Your first line of code",
          steps: [
            { type: "info", kicker: "Welcome", title: "Scripts make games come alive",
              body: "Every Roblox game is powered by **scripts** written in a language called **Luau**.\n\nA script is a list of instructions. The computer runs them **from top to bottom**, one line at a time." },
            { type: "info", title: "Meet print()",
              body: "`print` shows a message in the **Output** window. Developers use it constantly to see what their code is doing.\n\nText inside quotes is called a **string**.",
              code: `print("Hello, world!")`, run: true },
            { type: "quiz", q: "Where does a `print` message show up?",
              options: ["In the Output window", "As a big title on the player's screen", "In the chat for every player", "Nowhere, it's secret"], answer: 0 },
            { type: "fill", q: "Make the script print **Hi!**", code: `print(___)`,
              bank: [`"Hi!"`, `Hi!`, `[Hi!]`, `print`], answers: [`"Hi!"`],
              explain: "Text always needs quotes around it." },
            { type: "code", title: "Hello, world!",
              task: "Write a line of code that prints `Hello, world!`",
              starter: "-- Write your code below\n",
              check: `__check(#__lines() > 0, "Use print(...) to show a message")
__check(__outHas("hello"), 'Your message should say "Hello, world!"')`,
              hints: ["Use `print( )` with your text inside the brackets.", "Text needs quotes: `print(\"Hello, world!\")`"],
              solution: `print("Hello, world!")` },
            { type: "code", title: "Top to bottom",
              task: "Print `I am learning Luau`, then on the **next line** print the name of your favourite game.",
              starter: "",
              check: `__check(#__lines() >= 2, "Print two messages - one print on each line")
__check(__lines()[1]:lower():find("learning"), 'The first message should be "I am learning Luau"')`,
              hints: ["You need two `print(...)` lines, one under the other."],
              solution: `print("I am learning Luau")\nprint("Tower of Hell")` },
          ],
        },
        {
          id: "u1l2", title: "Comments & bugs", blurb: "Notes, errors and fixing them",
          steps: [
            { type: "info", title: "Comments are notes for humans",
              body: "Anything after `--` is a **comment**. The computer skips it. Use comments to explain your code.\n\nFor longer notes, wrap them in `--[[` and `]]`.",
              code: `-- This line is ignored\nprint("This line runs")\n\n--[[\nThis whole block\nis ignored too\n]]`, run: true },
            { type: "quiz", q: "What does this code print?",
              code: `-- print("A")\nprint("B")\n--[[\nprint("C")\n]]`,
              options: ["B", "A and B", "A, B and C", "Nothing"], answer: 0 },
            { type: "info", title: "Errors happen to everyone",
              body: "When code has a mistake it stops and shows an **error** with the **line number**, like:\n\n`YourCode:1: attempt to call a nil value`\n\nLuau is **case-sensitive**: `print` works, but `Print` and `PRINT` don't exist." },
            { type: "code", title: "Bug hunt",
              task: "This code has a bug. Press **RUN** to see the error, then fix it.",
              starter: `Print("Bugs are no match for me")`,
              check: `__check(__outHas("bugs are no match"), "Make the message print")`,
              hints: ["Luau is case-sensitive. Look closely at the first letter."],
              solution: `print("Bugs are no match for me")` },
            { type: "code", title: "Double trouble",
              task: "This code has **two** bugs. Fix them so both lines print.",
              starter: `print("Missing something)\nprint("Almost there!"`,
              check: `__check(#__lines() >= 2, "Both lines should print")`,
              hints: ["Every string needs a quote at the start **and** the end.", "Every `(` needs a matching `)`."],
              solution: `print("Missing something")\nprint("Almost there!")` },
            { type: "quiz", q: "Which line will work?",
              options: ["`print(\"Ready\")`", "`Print(\"Ready\")`", "`print(Ready\")`", "`print(\"Ready\"`"], answer: 0 },
          ],
        },
        {
          id: "u1l3", title: "Variables", blurb: "Labelled boxes for values",
          steps: [
            { type: "info", title: "Variables store values",
              body: "A **variable** is like a labelled box. `local` creates a new one.\n\nWhen you print a variable, don't use quotes - you want what's **inside** the box, not its name.",
              code: `local coins = 50\nlocal playerName = "Builderman"\nprint(playerName)\nprint(coins)`, run: true },
            { type: "info", title: "Changing a variable",
              body: "Use `=` to put a new value in the box. You only write `local` the **first** time.",
              code: `local coins = 50\ncoins = coins + 10\nprint(coins)`, run: true },
            { type: "quiz", q: "What does this print?", code: `local lives = 3\nlives = lives - 1\nprint(lives)`,
              options: ["2", "3", "lives", "-1"], answer: 0 },
            { type: "fill", q: "Fill in the variable name so this works", code: `local ___ = "Builderman"\nprint(playerName)`,
              bank: ["playerName", "PlayerName", `"playerName"`, "name"], answers: ["playerName"],
              explain: "Names must match exactly, capital letters included." },
            { type: "quiz", q: "Which is **not** a valid variable name?",
              options: ["`2coins`", "`coins2`", "`_coins`", "`totalCoins`"], answer: 0,
              explain: "Names can't start with a number." },
            { type: "code", title: "Name tag",
              task: "Create a variable called `playerName` that holds your name (as text), then print it.",
              starter: "",
              check: `__check(type(playerName) == "string", "Create a variable called playerName that holds text in quotes")
__check(__outHas(playerName), "Print the playerName variable")`,
              hints: ["Start with `local playerName = \"...\"`", "Then `print(playerName)` - no quotes around playerName!"],
              solution: `local playerName = "Alex"\nprint(playerName)` },
            { type: "code", title: "Level up",
              task: "Add 4 to `level` so the script prints `5`. Change the variable, don't just print 5!",
              starter: `local level = 1\n-- Add 4 to level here\n\nprint(level)`,
              check: `__check(level == 5, "level should end up as 5")`,
              hints: ["`level = level + 4`"],
              solution: `local level = 1\nlevel = level + 4\nprint(level)` },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Numbers & Text",
      description: "Math, strings and true/false",
      color: "#ce82ff", colorDark: "#a568cc",
      lessons: [
        {
          id: "u2l1", title: "Math", blurb: "Calculate stuff",
          steps: [
            { type: "info", title: "Math operators",
              body: "- `+` add, `-` subtract, `*` multiply, `/` divide\n- `%` remainder after dividing\n- `^` power",
              code: `print(10 + 5)\nprint(10 * 5)\nprint(10 / 4)\nprint(10 % 3)\nprint(2 ^ 3)`, run: true },
            { type: "quiz", q: "What does `print(7 % 3)` show?", options: ["1", "2", "2.33", "21"], answer: 0,
              explain: "7 ÷ 3 = 2 with **1** left over." },
            { type: "info", title: "Shortcuts",
              body: "Changing a variable by some amount is so common there's a shortcut:\n\n- `coins += 5` means `coins = coins + 5`\n- also `-=`, `*=` and `/=`",
              code: `local coins = 10\ncoins += 5\ncoins *= 2\nprint(coins)`, run: true },
            { type: "fill", q: "Take 25 away from health", code: `local health = 100\nhealth ___ 25\nprint(health) -- 75`,
              bank: ["-=", "+=", "=", "*="], answers: ["-="] },
            { type: "code", title: "Shop math",
              task: "Make a variable called `total` that holds `swordPrice` times `amount`. Use the variables - don't type the answer yourself!",
              starter: `local swordPrice = 150\nlocal amount = 3\n-- Make total here\n\nprint(total)`,
              check: `__check(total == 450, "total should be swordPrice * amount")
__check(not __source:find("450"), "Calculate it with the variables instead of typing 450")`,
              hints: ["Multiply with `*`: `local total = swordPrice * amount`"],
              solution: `local swordPrice = 150\nlocal amount = 3\nlocal total = swordPrice * amount\nprint(total)` },
            { type: "code", title: "Coin collector",
              task: "Use the `+=` shortcut to add 25 to `coins`.",
              starter: `local coins = 10\n-- Add 25 here\n\nprint(coins)`,
              check: `__check(coins == 35, "coins should end up as 35")
__check(__source:find("+=", 1, true), "Use the += shortcut")`,
              solution: `local coins = 10\ncoins += 25\nprint(coins)` },
          ],
        },
        {
          id: "u2l2", title: "Strings", blurb: "Working with text",
          steps: [
            { type: "info", title: "Joining text",
              body: "Glue strings together with `..` (two dots).",
              code: `local name = "Noob"\nprint("Hello, " .. name .. "!")`, run: true },
            { type: "quiz", q: "What does `print(\"5\" .. \"5\")` show?", options: ["55", "10", "5 5", "An error"], answer: 0,
              explain: "These are strings, so `..` joins them as text." },
            { type: "info", title: "Handy string tools",
              body: "- `#text` gives the length\n- `string.upper(text)` makes it CAPITALS\n- `..` also works with numbers: `\"Score: \" .. 100`\n- `tostring(5)` turns a number into text, `tonumber(\"5\")` does the reverse",
              code: `local name = "builderman"\nprint(#name)\nprint(string.upper(name))\nprint("Score: " .. 100)`, run: true },
            { type: "info", title: "Backtick strings",
              body: "Strings in **backticks** can drop variables straight in with `{ }`. Super handy!",
              code: "local coins = 30\nprint(`You have {coins} coins`)", run: true },
            { type: "fill", q: "Join the text and the variable", code: `local player = "Alex"\nprint("Welcome, " ___ player)`,
              bank: ["..", "+", "&", "."], answers: [".."] },
            { type: "code", title: "Welcome message",
              task: "Print exactly `Builderman is level 7` using the two variables (don't type the name or number yourself).",
              starter: `local playerName = "Builderman"\nlocal level = 7\n`,
              check: `__check(__outHas("Builderman is level 7"), "Print exactly: Builderman is level 7")
__check(not __source:find("Builderman is", 1, true), "Use the playerName variable instead of typing the name")
__check(not __source:find("level 7", 1, true), "Use the level variable instead of typing 7")`,
              hints: ["Join them: `playerName .. \" is level \" .. level`", "Mind the spaces inside the quotes!"],
              solution: `local playerName = "Builderman"\nlocal level = 7\nprint(playerName .. " is level " .. level)` },
          ],
        },
        {
          id: "u2l3", title: "True, false & nil", blurb: "Booleans and comparisons",
          steps: [
            { type: "info", title: "Booleans",
              body: "A **boolean** is either `true` or `false`. Comparisons give you booleans:\n\n- `==` equal, `~=` not equal\n- `<` `>` `<=` `>=`",
              code: `print(5 > 3)\nprint(10 == 10)\nprint(4 ~= 4)`, run: true },
            { type: "quiz", q: "Which one **checks** whether two things are equal?", options: ["`==`", "`=`", "`~=`", "`===`"], answer: 0,
              explain: "`=` puts a value in a variable. `==` asks a question." },
            { type: "quiz", q: "What does `print(3 ~= 4)` show?", options: ["true", "false", "nil", "3"], answer: 0,
              explain: "`~=` means \"is not equal to\". 3 is not 4, so it's true." },
            { type: "info", title: "nil means nothing",
              body: "`nil` means **no value**. A variable you never gave a value is `nil` - and so is a **misspelled** one! This is a very common bug.",
              code: `local score = 10\nprint(score)\nprint(Score) -- wrong capital letter: nil`, run: true },
            { type: "fill", q: "Make `isDead` true when health is 0", code: `local health = 0\nlocal isDead = health ___ 0\nprint(isDead) -- true`,
              bank: ["==", "=", "~=", ">"], answers: ["=="] },
            { type: "code", title: "Can they afford it?",
              task: "Set `canAfford` to `true` if `coins` is **at least** `price`, using a comparison (not by typing true).",
              starter: `local coins = 120\nlocal price = 100\nlocal canAfford = \n\nprint(canAfford)`,
              check: `__check(canAfford == true, "canAfford should be true")
__check(__source:find("coins%s*>=%s*price") or __source:find("price%s*<=%s*coins"), "Compare coins and price with >=")`,
              hints: ["\"At least\" means greater than **or equal**: `>=`"],
              solution: `local coins = 120\nlocal price = 100\nlocal canAfford = coins >= price\n\nprint(canAfford)` },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Making Decisions",
      description: "if, else and logic",
      color: "#1cb0f6", colorDark: "#1899d6",
      lessons: [
        {
          id: "u3l1", title: "if statements", blurb: "Run code only sometimes",
          steps: [
            { type: "info", title: "if ... then ... end",
              body: "Code inside an `if` only runs when the condition is **true**. Indent the inside so it's easy to read.",
              code: `local health = 20\nif health < 50 then\n    print("Find a med kit!")\nend`, run: true },
            { type: "order", q: "Build an `if` that prints **Winner!** when score is over 100",
              lines: ["if score > 100 then", "    print(\"Winner!\")", "end"], extra: ["if score > 100", "end)"] },
            { type: "quiz", q: "What does this print?", code: `local coins = 5\nif coins > 10 then\n    print("Rich")\nend\nprint("Done")`,
              options: ["Done", "Rich, then Done", "Rich", "Nothing"], answer: 0 },
            { type: "code", title: "VIP door",
              task: "If `isVIP` is true, print `Welcome to the VIP room!`",
              starter: `local isVIP = true\n`,
              check: `__check(__source:find("if"), "Use an if statement")
__check(__outHas("vip room"), "Print: Welcome to the VIP room!")`,
              solution: `local isVIP = true\nif isVIP then\n    print("Welcome to the VIP room!")\nend` },
            { type: "code", title: "Speed limit",
              task: "If `speed` is greater than 100, print `Too fast!` **and** set `speed` back to 100.",
              starter: `local speed = 120\n\n\nprint(speed)`,
              check: `__check(__source:find("if"), "Use an if statement")
__check(__outHas("too fast"), "Print: Too fast!")
__check(speed == 100, "Set speed to 100 inside the if")`,
              hints: ["Both lines go between `then` and `end`."],
              solution: `local speed = 120\nif speed > 100 then\n    print("Too fast!")\n    speed = 100\nend\nprint(speed)` },
          ],
        },
        {
          id: "u3l2", title: "else & elseif", blurb: "Pick between options",
          steps: [
            { type: "info", title: "else and elseif",
              body: "`elseif` checks another condition, `else` catches everything left over. Only the **first** true branch runs.",
              code: `local score = 72\nif score >= 90 then\n    print("Gold medal")\nelseif score >= 70 then\n    print("Silver medal")\nelse\n    print("Bronze medal")\nend`, run: true },
            { type: "quiz", q: "In the code above, if `score` was **95**, what would print?",
              options: ["Gold medal", "Silver medal", "Gold medal and Silver medal", "Bronze medal"], answer: 0,
              explain: "95 >= 90 is true, so the first branch runs and the rest are skipped." },
            { type: "fill", q: "Complete the health check",
              code: `if hp <= 0 then\n    print("Dead")\n___ hp < 30 then\n    print("Low health")\n___\n    print("OK")\nend`,
              bank: ["elseif", "else", "else if", "end"], answers: ["elseif", "else"] },
            { type: "code", title: "Health status",
              task: "Using `if`, `elseif` and `else`:\n- 0 or less → print `Dead`\n- less than 50 → print `Hurt`\n- otherwise → print `Healthy`",
              starter: `local health = 30\n\n`,
              check: `__check(__source:find("elseif") and __source:find("else%s"), "Use if, elseif and else")
__check(__outHas("hurt"), "With health = 30 it should print Hurt")
__check(not __outHas("healthy") and not __outHas("dead"), "Only one message should print")`,
              hints: ["Start with the `<= 0` check, then `elseif health < 50 then`."],
              solution: `local health = 30\nif health <= 0 then\n    print("Dead")\nelseif health < 50 then\n    print("Hurt")\nelse\n    print("Healthy")\nend` },
          ],
        },
        {
          id: "u3l3", title: "and, or, not", blurb: "Combine conditions",
          steps: [
            { type: "info", title: "Combining conditions",
              body: "- `a and b` → true only if **both** are true\n- `a or b` → true if **either** is true\n- `not a` → flips true and false",
              code: `local hasKey = true\nlocal doorLocked = true\nif hasKey and doorLocked then\n    print("You unlock the door")\nend\nif not hasKey then\n    print("You need a key")\nend`, run: true },
            { type: "quiz", q: "What does `print(true and false)` show?", options: ["false", "true", "nil", "An error"], answer: 0 },
            { type: "quiz", q: "What does `print(false or true)` show?", options: ["true", "false", "nil", "An error"], answer: 0 },
            { type: "code", title: "Access check",
              task: "Print `Access granted` if `level` is at least 10 **or** the player has a pass.",
              starter: `local level = 12\nlocal hasPass = false\n`,
              check: `__check(__source:find("or"), "Use or")
__check(__outHas("access granted"), "Print: Access granted")`,
              solution: `local level = 12\nlocal hasPass = false\nif level >= 10 or hasPass then\n    print("Access granted")\nend` },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Loops",
      description: "Repeat things without copy-paste",
      color: "#ff9600", colorDark: "#e08600",
      lessons: [
        {
          id: "u4l1", title: "for loops", blurb: "Count and repeat",
          steps: [
            { type: "info", title: "Counting with for",
              body: "A `for` loop repeats code while counting. `i` goes from the first number to the last.",
              code: `for i = 1, 5 do\n    print(i)\nend`, run: true },
            { type: "info", title: "Counting by steps",
              body: "Add a third number to change the step. Use a negative step to count down.",
              code: `for i = 10, 1, -3 do\n    print(i)\nend\nfor i = 0, 20, 10 do\n    print("Wave " .. i)\nend`, run: true },
            { type: "quiz", q: "How many times does this print Hi?", code: `for i = 1, 3 do\n    print("Hi")\nend`, options: ["3", "2", "4", "1"], answer: 0 },
            { type: "order", q: "Build a countdown from 3 to 1, then print **Liftoff!**",
              lines: ["for i = 3, 1, -1 do", "    print(i)", "end", "print(\"Liftoff!\")"], extra: ["for i = 1, 3 do"] },
            { type: "code", title: "Count to 10",
              task: "Use a `for` loop to print the numbers 1 to 10.",
              starter: "",
              check: `__check(__source:find("for"), "Use a for loop")
local L = __lines()
__check(#L == 10, "Print exactly 10 lines")
for i = 1, 10 do __check(L[i] == tostring(i), "Line " .. i .. " should be " .. i) end`,
              solution: `for i = 1, 10 do\n    print(i)\nend` },
            { type: "code", title: "Five times table",
              task: "Print the 5 times table: `5, 10, 15 ... 50` (one number per line).",
              starter: "",
              check: `local L = __lines()
__check(#L == 10, "Print 10 numbers")
for i = 1, 10 do __check(L[i] == tostring(i * 5), "Line " .. i .. " should be " .. i * 5) end`,
              hints: ["Either step by 5: `for i = 5, 50, 5 do`, or multiply: `print(i * 5)`"],
              solution: `for i = 1, 10 do\n    print(i * 5)\nend` },
          ],
        },
        {
          id: "u4l2", title: "while & waiting", blurb: "Loops and time",
          steps: [
            { type: "info", title: "while loops",
              body: "`while` repeats as long as its condition is true.",
              code: `local fuel = 3\nwhile fuel > 0 do\n    print("Fuel: " .. fuel)\n    fuel -= 1\nend\nprint("Out of fuel")`, run: true },
            { type: "info", title: "task.wait()",
              body: "`task.wait(seconds)` pauses the script. In a real game, a loop that **never waits** freezes everything!\n\nIn Luau Quest, game time is simulated, so waiting is instant - but it still counts.",
              code: `for i = 3, 1, -1 do\n    print(i)\n    task.wait(1)\nend\nprint("Go!")`, run: true },
            { type: "quiz", q: "What's wrong with this in a Roblox game?", code: `while true do\n    print("hi")\nend`,
              options: ["It never waits, so the game freezes", "Nothing", "while loops aren't allowed", "It only runs once"], answer: 0 },
            { type: "info", title: "break",
              body: "`break` jumps out of a loop straight away.",
              code: `local n = 0\nwhile true do\n    n += 1\n    if n == 3 then\n        break\n    end\nend\nprint(n)`, run: true },
            { type: "code", title: "Round timer",
              task: "Count down from 5 to 1, printing each number and **waiting 1 second** between them. Then print `Round over!`",
              starter: "",
              check: `local L = __lines()
for i = 1, 5 do __check(L[i] == tostring(6 - i), "Line " .. i .. " should be " .. (6 - i)) end
__check(__outHas("round over"), "Finish with: Round over!")
__check(__clock() >= 4, "Use task.wait(1) between the numbers")`,
              hints: ["`for i = 5, 1, -1 do`", "Put `task.wait(1)` inside the loop."],
              solution: `for i = 5, 1, -1 do\n    print(i)\n    task.wait(1)\nend\nprint("Round over!")` },
            { type: "code", title: "Day and night",
              task: "`Lighting.ClockTime` is the time of day (0-24). Make a loop that runs **forever**: add 1 to `ClockTime`, then wait 1 second.",
              starter: `local Lighting = game:GetService("Lighting")\n\n`,
              watch: `local L = game:GetService("Lighting")
local start = L.ClockTime
task.wait(3.5)
__check((L.ClockTime - start) % 24 >= 2.5, "ClockTime should go up by 1 every second")`,
              hints: ["`while true do` ... `end` runs forever.", "Inside: `Lighting.ClockTime += 1` and `task.wait(1)`"],
              solution: `local Lighting = game:GetService("Lighting")\n\nwhile true do\n    Lighting.ClockTime += 1\n    task.wait(1)\nend`,
              success: "That's a real day/night cycle - this exact code works in Roblox Studio!" },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Functions",
      description: "Package code to reuse it",
      color: "#ff86d0", colorDark: "#e070b8",
      lessons: [
        {
          id: "u5l1", title: "Making functions", blurb: "Write once, use lots",
          steps: [
            { type: "info", title: "Functions",
              body: "A **function** is a named block of code you can run whenever you want by **calling** it.",
              code: `local function cheer()\n    print("Hip hip hooray!")\nend\n\ncheer()\ncheer()`, run: true },
            { type: "info", title: "Parameters",
              body: "Functions can take **parameters** - values you pass in when calling.",
              code: `local function greet(name)\n    print("Hi, " .. name .. "!")\nend\n\ngreet("Alex")\ngreet("Sam")`, run: true },
            { type: "quiz", q: "In `local function heal(amount)`, what is `amount`?",
              options: ["A parameter - a value passed in when it's called", "The function's name", "A loop counter", "A string"], answer: 0 },
            { type: "fill", q: "Name the function so the call works", code: `local function ___(name)\n    print("Bye " .. name)\nend\n\nsayBye("Alex")`,
              bank: ["sayBye", "saybye", "sayBye()", `"sayBye"`], answers: ["sayBye"] },
            { type: "code", title: "Greeter",
              task: "Write a function `greet(name)` that prints `Welcome, <name>!` - for example `greet(\"Zed\")` prints `Welcome, Zed!`",
              starter: "",
              check: `__check(type(greet) == "function", "Create a function called greet")
local before = #__lines()
greet("Zed")
local line = __lines()[before + 1]
__check(line and line:find("Welcome, Zed!", 1, true), 'greet("Zed") should print: Welcome, Zed!')`,
              hints: ["`local function greet(name)` ... `end`", "Inside: `print(\"Welcome, \" .. name .. \"!\")`"],
              solution: `local function greet(name)\n    print("Welcome, " .. name .. "!")\nend\n\ngreet("Alex")` },
          ],
        },
        {
          id: "u5l2", title: "Return values", blurb: "Get answers back",
          steps: [
            { type: "info", title: "return",
              body: "`return` sends a value **back** to whoever called the function. Printing only shows it; returning lets other code use it.",
              code: `local function double(n)\n    return n * 2\nend\n\nlocal result = double(21)\nprint(result)`, run: true },
            { type: "quiz", q: "What does this print?", code: `local function add(a, b)\n    return a + b\nend\nprint(add(2, 3) + 1)`,
              options: ["6", "5", "231", "An error"], answer: 0 },
            { type: "code", title: "Damage calculator",
              task: "Write `getDamage(base, multiplier)` that **returns** `base` times `multiplier`.",
              starter: "",
              check: `__check(type(getDamage) == "function", "Create a function called getDamage")
__check(getDamage(10, 2) == 20, "getDamage(10, 2) should return 20")
__check(getDamage(7, 3) == 21, "getDamage(7, 3) should return 21")`,
              hints: ["`return base * multiplier`"],
              solution: `local function getDamage(base, multiplier)\n    return base * multiplier\nend` },
            { type: "code", title: "Even or odd",
              task: "Write `isEven(n)` that returns `true` if `n` is even and `false` if it's odd.",
              starter: "",
              check: `__check(type(isEven) == "function", "Create a function called isEven")
__check(isEven(4) == true, "isEven(4) should return true")
__check(isEven(7) == false, "isEven(7) should return false")
__check(isEven(0) == true, "isEven(0) should return true")`,
              hints: ["Even numbers have no remainder when divided by 2: `n % 2`", "`return n % 2 == 0`"],
              solution: `local function isEven(n)\n    return n % 2 == 0\nend` },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Tables",
      description: "Lists and dictionaries",
      color: "#00cd9c", colorDark: "#00a57e",
      lessons: [
        {
          id: "u6l1", title: "Lists", blurb: "Many values in one variable",
          steps: [
            { type: "info", title: "Tables as lists",
              body: "A **table** holds many values. Get one with `[number]` - counting starts at **1**. `#` gives how many there are.",
              code: `local fruits = {"Apple", "Banana", "Cherry"}\nprint(fruits[1])\nprint(#fruits)`, run: true },
            { type: "info", title: "Adding and looping",
              body: "`table.insert` adds to the end. `ipairs` loops through every item with its position.",
              code: `local inventory = {"Sword", "Shield"}\ntable.insert(inventory, "Potion")\n\nfor i, item in ipairs(inventory) do\n    print(i, item)\nend`, run: true },
            { type: "quiz", q: "What does this print?", code: `local colors = {"Red", "Green", "Blue"}\nprint(colors[2])`,
              options: ["Green", "Red", "Blue", "2"], answer: 0 },
            { type: "code", title: "Backpack",
              task: "1. Add `\"Bow\"` to the end of `backpack`\n2. Print every item using a `for` loop",
              starter: `local backpack = {"Sword", "Shield", "Potion"}\n`,
              check: `__check(backpack[4] == "Bow" and #backpack == 4, 'Add "Bow" to the end with table.insert')
__check(__source:find("for"), "Print the items with a for loop")
for _, item in ipairs(backpack) do __check(__outHas(item), "Print every item - missing " .. item) end`,
              solution: `local backpack = {"Sword", "Shield", "Potion"}\ntable.insert(backpack, "Bow")\nfor _, item in ipairs(backpack) do\n    print(item)\nend` },
            { type: "code", title: "High score",
              task: "Loop through `scores` to find the biggest one. Store it in `best` and print it.",
              starter: `local scores = {12, 45, 7, 88, 23}\nlocal best = 0\n\n\nprint(best)`,
              check: `__check(best == 88, "best should be the biggest score")
__check(not __source:find("best%s*=%s*88"), "Find it with a loop instead of typing 88")`,
              hints: ["Loop with `for _, s in ipairs(scores) do`", "If `s > best`, then set `best = s`."],
              solution: `local scores = {12, 45, 7, 88, 23}\nlocal best = 0\nfor _, s in ipairs(scores) do\n    if s > best then\n        best = s\n    end\nend\nprint(best)` },
          ],
        },
        {
          id: "u6l2", title: "Dictionaries", blurb: "Values with names",
          steps: [
            { type: "info", title: "Key = value",
              body: "Tables can also store values under **names** (keys). Read them with a dot.",
              code: `local stats = {\n    Health = 100,\n    Speed = 16,\n    Name = "Knight",\n}\nprint(stats.Name)\nstats.Health -= 30\nprint(stats.Health)`, run: true },
            { type: "info", title: "Looping with pairs",
              body: "`pairs` loops over every key and value. The order isn't guaranteed!",
              code: `local stats = {Health = 100, Speed = 16}\nfor key, value in pairs(stats) do\n    print(key, value)\nend`, run: true },
            { type: "fill", q: "Print the Bow's price", code: `local prices = {Sword = 100, Bow = 75}\nprint(prices.___) -- 75`,
              bank: ["Bow", "bow", `"Bow"`, "75"], answers: ["Bow"] },
            { type: "quiz", q: "Which loop should you use for a table like `{Health = 100, Speed = 16}`?",
              options: ["`pairs`", "`ipairs`", "`for i = 1, 10`", "You can't loop over it"], answer: 0,
              explain: "`ipairs` only goes through numbered items 1, 2, 3..." },
            { type: "code", title: "Item shop",
              task: "1. Add a `Potion` that costs `25`\n2. Change the `Sword` price to `80` (sale!)\n3. Print each item and its price with `pairs`",
              starter: `local shop = {\n    Sword = 100,\n    Shield = 60,\n}\n`,
              check: `__check(shop.Potion == 25, "Add Potion = 25 to the shop")
__check(shop.Sword == 80, "Change the Sword price to 80")
__check(__source:find("pairs"), "Loop with pairs")
__check(__outHas("potion") and __outHas("shield"), "Print every item")`,
              hints: ["`shop.Potion = 25`", "`for item, price in pairs(shop) do`"],
              solution: `local shop = {\n    Sword = 100,\n    Shield = 60,\n}\nshop.Potion = 25\nshop.Sword = 80\nfor item, price in pairs(shop) do\n    print(item, price)\nend` },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Building with Code",
      description: "Parts, properties and the game tree",
      color: "#7c6cf2", colorDark: "#5e4fd6",
      lessons: [
        {
          id: "u7l1", title: "Parts from code", blurb: "Instance.new",
          steps: [
            { type: "info", title: "Everything is an Instance",
              body: "Every object in a Roblox game - parts, models, scripts, players - is an **Instance**. They're arranged in a tree (the **Explorer** in Studio).\n\n`game` is the top. `workspace` is the 3D world. Something only appears in the world when its **Parent** is `workspace`." },
            { type: "info", title: "Instance.new",
              body: "`Instance.new(\"Part\")` creates a part. Set its `Parent` to put it in the world.\n\nNotice the `:` in `part:GetFullName()` - that's how you call an instance's **methods**.",
              code: `local part = Instance.new("Part")\npart.Name = "MyPart"\npart.Parent = workspace\nprint(part:GetFullName())`, run: true },
            { type: "quiz", q: "You made a part with `Instance.new(\"Part\")`, but you can't see it in the game. Why?",
              options: ["Its Parent isn't set to workspace", "Parts are invisible by default", "You need to call part:Show()", "Instance.new only works in LocalScripts"], answer: 0 },
            { type: "order", q: "Create a part named **Coin** and put it in the world (set Name before Parent)",
              lines: [`local coin = Instance.new("Part")`, `coin.Name = "Coin"`, `coin.Parent = workspace`],
              extra: [`coin.Parent = game`, `local coin = Part.new()`] },
            { type: "code", title: "Hello, Part!",
              task: "Create a **Part** named `FirstPart` and put it in `workspace`.",
              starter: "",
              check: `local p = workspace:FindFirstChild("FirstPart")
__check(p, 'Put a part named "FirstPart" into workspace')
__check(p:IsA("Part"), "FirstPart should be a Part")`,
              solution: `local part = Instance.new("Part")\npart.Name = "FirstPart"\npart.Parent = workspace` },
          ],
        },
        {
          id: "u7l2", title: "Properties", blurb: "Size, position, colour",
          steps: [
            { type: "info", title: "Properties",
              body: "- `Size` and `Position` use `Vector3.new(x, y, z)`\n- `Anchored = true` stops it falling\n- `Color` uses `Color3.fromRGB(red, green, blue)` (0-255)\n- `Transparency` goes from 0 (solid) to 1 (invisible)\n- `Material` uses an Enum like `Enum.Material.Neon`",
              code: `local part = Instance.new("Part")\npart.Size = Vector3.new(4, 4, 4)\npart.Position = Vector3.new(0, 10, 0)\npart.Anchored = true\npart.Color = Color3.fromRGB(255, 0, 0)\npart.Material = Enum.Material.Neon\npart.Parent = workspace\nprint(part.Position, part.Material)`, run: true },
            { type: "quiz", q: "Which line stops a part from falling?",
              options: ["`part.Anchored = true`", "`part.CanCollide = true`", "`part.Falling = false`", "`part.Gravity = 0`"], answer: 0 },
            { type: "fill", q: "Move the part 10 studs up", code: `part.Position = ___(0, 10, 0)`,
              bank: ["Vector3.new", "Color3.new", "Vector3", "Position.new"], answers: ["Vector3.new"] },
            { type: "quiz", q: "Which line makes a part red?",
              options: ["`part.Color = Color3.fromRGB(255, 0, 0)`", "`part.Color = \"red\"`", "`part.Color = Color3.fromRGB(0, 255, 0)`", "`part.Red = true`"], answer: 0 },
            { type: "code", title: "Glowing platform",
              task: "Make a part named `Platform` that is:\n- size `10, 1, 10`\n- at position `0, 5, 0`\n- anchored\n- made of `Neon`\n- in `workspace`",
              starter: `local platform = Instance.new("Part")\n`,
              check: `local p = workspace:FindFirstChild("Platform")
__check(p, 'Put a part named "Platform" in workspace')
__check(p.Size == Vector3.new(10, 1, 10), "Size should be Vector3.new(10, 1, 10)")
__check(p.Position == Vector3.new(0, 5, 0), "Position should be Vector3.new(0, 5, 0)")
__check(p.Anchored, "Anchor the platform")
__check(p.Material == Enum.Material.Neon, "Material should be Enum.Material.Neon")`,
              hints: ["`platform.Size = Vector3.new(10, 1, 10)`", "`platform.Material = Enum.Material.Neon`"],
              solution: `local platform = Instance.new("Part")\nplatform.Name = "Platform"\nplatform.Size = Vector3.new(10, 1, 10)\nplatform.Position = Vector3.new(0, 5, 0)\nplatform.Anchored = true\nplatform.Material = Enum.Material.Neon\nplatform.Parent = workspace` },
            { type: "code", title: "Bug hunt: position",
              task: "This should move the part up to Y = 20, but it errors. Fix it!",
              starter: `local part = Instance.new("Part")\npart.Anchored = true\npart.Parent = workspace\n\npart.Position.Y = 20`,
              check: `__check(part.Position.Y == 20, "The part's Y position should be 20")`,
              hints: ["You can't change just the Y of a Vector3 - set a whole new one: `part.Position = Vector3.new(...)`"],
              solution: `local part = Instance.new("Part")\npart.Anchored = true\npart.Parent = workspace\n\npart.Position = Vector3.new(0, 20, 0)` },
          ],
        },
        {
          id: "u7l3", title: "Finding things", blurb: "Search, loop, clone, destroy",
          steps: [
            { type: "info", title: "Finding children",
              body: "- `workspace.Coins` errors if Coins doesn't exist\n- `workspace:FindFirstChild(\"Coins\")` gives `nil` instead - safer!\n- `folder:GetChildren()` gives a list of everything inside",
              setup: `local f = Instance.new("Folder") f.Name = "Coins" f.Parent = workspace
for i = 1, 3 do local c = Instance.new("Part") c.Name = "Coin" .. i c.Parent = f end`,
              code: `local coins = workspace:FindFirstChild("Coins")\nfor _, coin in ipairs(coins:GetChildren()) do\n    print(coin.Name)\nend\nprint(workspace:FindFirstChild("Gems"))`, run: true },
            { type: "info", title: "Clone and Destroy",
              body: "`:Clone()` makes a copy (remember to set its Parent). `:Destroy()` deletes something for good.",
              code: `local part = Instance.new("Part")\npart.Name = "Original"\npart.Parent = workspace\n\nlocal copy = part:Clone()\ncopy.Name = "Copy"\ncopy.Parent = workspace\n\npart:Destroy()\nprint(workspace:FindFirstChild("Original"), workspace:FindFirstChild("Copy"))`, run: true },
            { type: "quiz", q: "There's **no** part called Lava. What does `workspace:FindFirstChild(\"Lava\")` do?",
              options: ["Gives back nil", "Errors", "Creates a Lava part", "Waits forever"], answer: 0 },
            { type: "code", title: "Gold rush",
              task: "`workspace.Coins` is a folder full of coins. Loop through them and make every coin gold `Color3.fromRGB(255, 200, 0)` and `Neon`.",
              setup: `local f = Instance.new("Folder") f.Name = "Coins" f.Parent = workspace
for i = 1, 5 do local c = Instance.new("Part") c.Name = "Coin" c.Anchored = true c.Size = Vector3.new(2, 2, 2) c.Position = Vector3.new(i * 5 - 15, 1, -12) c.Parent = f end`,
              starter: `local coins = workspace.Coins\n`,
              check: `for _, c in ipairs(workspace.Coins:GetChildren()) do
    __check(c.Color == Color3.fromRGB(255, 200, 0), "Every coin should be Color3.fromRGB(255, 200, 0)")
    __check(c.Material == Enum.Material.Neon, "Every coin should be Neon")
end`,
              hints: ["`for _, coin in ipairs(coins:GetChildren()) do`", "Inside the loop set `coin.Color` and `coin.Material`."],
              solution: `local coins = workspace.Coins\nfor _, coin in ipairs(coins:GetChildren()) do\n    coin.Color = Color3.fromRGB(255, 200, 0)\n    coin.Material = Enum.Material.Neon\nend` },
            { type: "code", title: "Clean up",
              task: "Destroy every part in `workspace` named `Trash`. Leave everything else alone.",
              setup: `for i = 1, 4 do local t = Instance.new("Part") t.Name = "Trash" t.Anchored = true t.Size = Vector3.new(2, 2, 2) t.Color = Color3.fromRGB(110, 90, 60) t.Position = Vector3.new(i * 5 - 12, 1, -10) t.Parent = workspace end
for i = 1, 2 do local k = Instance.new("Part") k.Name = "Keep" k.Anchored = true k.Size = Vector3.new(2, 4, 2) k.Color = Color3.fromRGB(28, 176, 246) k.Position = Vector3.new(i * 10 - 15, 2, -18) k.Parent = workspace end`,
              starter: "",
              check: `__check(workspace:FindFirstChild("Trash") == nil, "All Trash parts should be destroyed")
local keep = 0
for _, c in ipairs(workspace:GetChildren()) do if c.Name == "Keep" then keep += 1 end end
__check(keep == 2 and workspace:FindFirstChild("Baseplate"), "Don't destroy anything that isn't Trash!")`,
              hints: ["Loop over `workspace:GetChildren()`", "`if child.Name == \"Trash\" then child:Destroy() end`"],
              solution: `for _, child in ipairs(workspace:GetChildren()) do\n    if child.Name == "Trash" then\n        child:Destroy()\n    end\nend` },
            { type: "code", title: "Staircase",
              task: "Use a loop to build 10 anchored parts named `Step`. Step `i` goes at `Vector3.new(0, i, i * 2)` so each one is higher than the last.",
              starter: "",
              check: `local ys = {}
for _, c in ipairs(workspace:GetChildren()) do
    if c.Name == "Step" then
        __check(c.Anchored, "Anchor every step")
        ys[c.Position.Y] = true
    end
end
for i = 1, 10 do __check(ys[i], "Missing a step at height " .. i) end`,
              hints: ["`for i = 1, 10 do` and create the part inside the loop.", "`step.Position = Vector3.new(0, i, i * 2)`"],
              solution: `for i = 1, 10 do\n    local step = Instance.new("Part")\n    step.Name = "Step"\n    step.Anchored = true\n    step.Position = Vector3.new(0, i, i * 2)\n    step.Parent = workspace\nend`,
              success: "Paste this into a Script in Studio and you'll get a real staircase!" },
          ],
        },
      ],
    },
    // =====================================================================
    {
      title: "Events",
      description: "React to touches, players and clicks",
      color: "#ff4b4b", colorDark: "#ea2b2b",
      lessons: [
        {
          id: "u8l1", title: "Touched", blurb: "Kill bricks and heal pads",
          steps: [
            { type: "info", title: "Events",
              body: "**Events** let code react when something happens. `:Connect(function ... end)` runs your function **every time** the event fires.\n\n`script.Parent` is the object the script is inside - here, the pad.",
              code: `local pad = script.Parent\n\npad.Touched:Connect(function(otherPart)\n    print(otherPart.Name .. " touched the pad!")\nend)` },
            { type: "info", title: "Was it a player?",
              body: "Lots of things can touch a part. A player's character is a **Model** with a **Humanoid** inside, so check `otherPart.Parent` for one.",
              code: `pad.Touched:Connect(function(otherPart)\n    local humanoid = otherPart.Parent:FindFirstChild("Humanoid")\n    if humanoid then\n        print("A character touched me!")\n    end\nend)` },
            { type: "quiz", q: "Why check for a Humanoid?",
              options: ["Many things can touch a part - only characters have a Humanoid", "It makes the event faster", "Touched only works with Humanoids", "To anchor the part"], answer: 0 },
            { type: "order", q: "Build a kill brick",
              lines: ["local lava = script.Parent", "lava.Touched:Connect(function(hit)", "    local humanoid = hit.Parent:FindFirstChild(\"Humanoid\")", "    if humanoid then", "        humanoid.Health = 0", "    end", "end)"],
              extra: ["lava.Touched = function(hit)"] },
            { type: "code", title: "Lava!",
              task: "This script is inside a part called **Lava**. Make it kill any character that touches it.\n\nCareful: other parts can touch it too - your code must not error when they do!",
              setup: `local lava = Instance.new("Part") lava.Name = "Lava" lava.Anchored = true lava.Size = Vector3.new(14, 1, 8) lava.Position = Vector3.new(0, 0.5, -16) lava.Color = Color3.fromRGB(255, 72, 0) lava.Material = Enum.Material.Neon lava.Parent = workspace
script.Parent = lava`,
              starter: `local lava = script.Parent\n`,
              watch: `local char = __makeCharacter("Noob")
__touch(workspace.Lava, workspace.Baseplate)
task.wait(0.1)
__touch(workspace.Lava, char.HumanoidRootPart)
task.wait(0.1)
__check(char.Humanoid.Health == 0, "A character touched the lava but didn't die")`,
              hints: ["`lava.Touched:Connect(function(hit) ... end)`", "Use `hit.Parent:FindFirstChild(\"Humanoid\")` and check it isn't nil before using it."],
              solution: `local lava = script.Parent\n\nlava.Touched:Connect(function(hit)\n    local humanoid = hit.Parent:FindFirstChild("Humanoid")\n    if humanoid then\n        humanoid.Health = 0\n    end\nend)` },
            { type: "code", title: "Healing pad",
              task: "This script is inside **HealPad**. When a character touches it, set their Humanoid's `Health` to its `MaxHealth`.",
              setup: `local pad = Instance.new("Part") pad.Name = "HealPad" pad.Anchored = true pad.Size = Vector3.new(8, 1, 8) pad.Position = Vector3.new(0, 0.5, -14) pad.Color = Color3.fromRGB(88, 204, 2) pad.Material = Enum.Material.Neon pad.Parent = workspace
local spike = Instance.new("Part") spike.Name = "Spikes" spike.Anchored = true spike.Size = Vector3.new(8, 1, 8) spike.Position = Vector3.new(12, 0.5, -6) spike.Color = Color3.fromRGB(120, 120, 130) spike.Material = Enum.Material.DiamondPlate spike.Parent = workspace
spike.Touched:Connect(function(hit) local h = hit.Parent:FindFirstChild("Humanoid") if h then h:TakeDamage(10) end end)
script.Parent = pad`,
              starter: `local pad = script.Parent\n`,
              watch: `local char = __makeCharacter("Noob")
char.Humanoid.Health = 20
__touch(workspace.HealPad, workspace.Baseplate)
__touch(workspace.HealPad, char["Left Leg"])
task.wait(0.1)
__check(char.Humanoid.Health == 100, "The character should be healed to full health")`,
              hints: ["Same pattern as the lava!", "`humanoid.Health = humanoid.MaxHealth`"],
              solution: `local pad = script.Parent\n\npad.Touched:Connect(function(hit)\n    local humanoid = hit.Parent:FindFirstChild("Humanoid")\n    if humanoid then\n        humanoid.Health = humanoid.MaxHealth\n    end\nend)` },
          ],
        },
        {
          id: "u8l2", title: "Players & leaderstats", blurb: "React when players join",
          steps: [
            { type: "info", title: "PlayerAdded",
              body: "`game:GetService(\"Players\")` gets the Players service. Its `PlayerAdded` event fires whenever someone joins, and gives you the **player**.",
              code: `local Players = game:GetService("Players")\n\nPlayers.PlayerAdded:Connect(function(player)\n    print(player.Name .. " joined the game")\nend)` },
            { type: "info", title: "leaderstats",
              body: "Put a **Folder** named exactly `leaderstats` inside a player, and any **IntValue** inside it shows up on the leaderboard.",
              code: `Players.PlayerAdded:Connect(function(player)\n    local leaderstats = Instance.new("Folder")\n    leaderstats.Name = "leaderstats"\n    leaderstats.Parent = player\n\n    local coins = Instance.new("IntValue")\n    coins.Name = "Coins"\n    coins.Value = 0\n    coins.Parent = leaderstats\nend)` },
            { type: "quiz", q: "What must the folder be called for the leaderboard to show it?",
              options: ["`leaderstats`", "`Leaderstats`", "`leaderboard`", "`stats`"], answer: 0,
              explain: "Exactly `leaderstats`, all lowercase." },
            { type: "fill", q: "Make a whole-number stat", code: `local coins = Instance.new("___")\ncoins.Name = "Coins"\ncoins.Parent = leaderstats`,
              bank: ["IntValue", "Folder", "Part", "Number"], answers: ["IntValue"] },
            { type: "code", title: "Welcome!",
              task: "When a player joins, print `Welcome, <their name>!`",
              starter: `local Players = game:GetService("Players")\n`,
              watch: `__addPlayer("Guest123")
task.wait(0.1)
__check(__outHas("Welcome, Guest123!"), 'When Guest123 joins, print: Welcome, Guest123!')`,
              hints: ["`Players.PlayerAdded:Connect(function(player) ... end)`", "Use `player.Name`"],
              solution: `local Players = game:GetService("Players")\n\nPlayers.PlayerAdded:Connect(function(player)\n    print("Welcome, " .. player.Name .. "!")\nend)` },
            { type: "code", title: "Leaderboard",
              task: "When a player joins, give them `leaderstats` with:\n- `Coins` starting at `0`\n- `Level` starting at `1`",
              starter: `local Players = game:GetService("Players")\n`,
              watch: `local p = __addPlayer("Builderman")
task.wait(0.1)
local ls = p:FindFirstChild("leaderstats")
__check(ls and ls:IsA("Folder"), 'Each player needs a Folder named "leaderstats"')
local coins, level = ls:FindFirstChild("Coins"), ls:FindFirstChild("Level")
__check(coins and coins:IsA("IntValue"), "Add an IntValue named Coins to leaderstats")
__check(level and level:IsA("IntValue"), "Add an IntValue named Level to leaderstats")
__check(coins.Value == 0, "Coins should start at 0")
__check(level.Value == 1, "Level should start at 1")`,
              hints: ["Copy the leaderstats pattern from earlier in this lesson.", "Make a second IntValue for Level and set `.Value = 1`"],
              solution: `local Players = game:GetService("Players")\n\nPlayers.PlayerAdded:Connect(function(player)\n    local leaderstats = Instance.new("Folder")\n    leaderstats.Name = "leaderstats"\n    leaderstats.Parent = player\n\n    local coins = Instance.new("IntValue")\n    coins.Name = "Coins"\n    coins.Value = 0\n    coins.Parent = leaderstats\n\n    local level = Instance.new("IntValue")\n    level.Name = "Level"\n    level.Value = 1\n    level.Parent = leaderstats\nend)` },
          ],
        },
        {
          id: "u8l3", title: "Clicks & coins", blurb: "Reward your players",
          steps: [
            { type: "info", title: "ClickDetector",
              body: "Put a **ClickDetector** in a part to make it clickable. Its `MouseClick` event tells you **which player** clicked.",
              code: `local button = script.Parent\nlocal detector = button.ClickDetector\n\ndetector.MouseClick:Connect(function(player)\n    print(player.Name .. " clicked the button")\nend)` },
            { type: "code", title: "Coin button",
              task: "This script is inside **Button**, which has a ClickDetector. Every click gives the player who clicked **1 coin** (`player.leaderstats.Coins`).",
              setup: `local b = Instance.new("Part") b.Name = "Button" b.Anchored = true b.Size = Vector3.new(4, 2, 4) b.Position = Vector3.new(0, 1, -12) b.Color = Color3.fromRGB(255, 75, 75) b.Parent = workspace
Instance.new("ClickDetector", b)
script.Parent = b
local p = __addPlayer("Builderman")
local ls = Instance.new("Folder") ls.Name = "leaderstats" ls.Parent = p
local c = Instance.new("IntValue") c.Name = "Coins" c.Parent = ls`,
              starter: `local button = script.Parent\n`,
              watch: `local p = game:GetService("Players").Builderman
for i = 1, 3 do __click(workspace.Button.ClickDetector, p) task.wait(0.2) end
__check(p.leaderstats.Coins.Value == 3, "After 3 clicks the player should have 3 coins (has " .. p.leaderstats.Coins.Value .. ")")`,
              hints: ["`button.ClickDetector.MouseClick:Connect(function(player) ... end)`", "`player.leaderstats.Coins.Value += 1`"],
              solution: `local button = script.Parent\n\nbutton.ClickDetector.MouseClick:Connect(function(player)\n    player.leaderstats.Coins.Value += 1\nend)` },
            { type: "info", title: "From character to player",
              body: "`Touched` gives you a body part, not a player. `Players:GetPlayerFromCharacter(model)` finds the player who owns a character (or `nil` if it's not a player).",
              code: `local Players = game:GetService("Players")\n\ncoin.Touched:Connect(function(hit)\n    local player = Players:GetPlayerFromCharacter(hit.Parent)\n    if player then\n        print(player.Name .. " grabbed the coin")\n    end\nend)` },
            { type: "code", title: "Coin pickup",
              task: "This script is inside a **Coin** part. When a player touches it: give them **1 coin**, then **destroy** the coin so it can only be collected once.",
              setup: `local coin = Instance.new("Part") coin.Name = "Coin" coin.Anchored = true coin.Shape = Enum.PartType.Cylinder coin.Size = Vector3.new(0.6, 4, 4) coin.Position = Vector3.new(0, 2.5, -12) coin.Orientation = Vector3.new(0, 90, 0) coin.Color = Color3.fromRGB(255, 200, 0) coin.Material = Enum.Material.Neon coin.CanCollide = false coin.Parent = workspace
script.Parent = coin
local p = __addPlayer("Builderman")
local ls = Instance.new("Folder") ls.Name = "leaderstats" ls.Parent = p
local c = Instance.new("IntValue") c.Name = "Coins" c.Parent = ls`,
              starter: `local Players = game:GetService("Players")\nlocal coin = script.Parent\n`,
              watch: `local p = game:GetService("Players").Builderman
local coin = workspace.Coin
__touch(coin, workspace.Baseplate)
task.wait(0.1)
__touch(coin, p.Character.HumanoidRootPart)
__touch(coin, p.Character.Head)
task.wait(0.1)
__check(p.leaderstats.Coins.Value == 1, "Touching the coin should give exactly 1 coin (got " .. p.leaderstats.Coins.Value .. ")")
__check(workspace:FindFirstChild("Coin") == nil, "Destroy the coin after it's collected")`,
              hints: ["`local player = Players:GetPlayerFromCharacter(hit.Parent)`", "Inside `if player then`: add the coin, then `coin:Destroy()`"],
              solution: `local Players = game:GetService("Players")\nlocal coin = script.Parent\n\ncoin.Touched:Connect(function(hit)\n    local player = Players:GetPlayerFromCharacter(hit.Parent)\n    if player then\n        player.leaderstats.Coins.Value += 1\n        coin:Destroy()\n    end\nend)`,
              success: "You just built the core of almost every simulator game!" },
          ],
        },
      ],
    },
  ],
};
