# One Studio frame. Team scores expand when foul and turnover lines are off.
def label(c, s, x, y, font, color):
    c.text(s, x, y, font=font, color=color, align="center")

def side(c, x, t, big):
    label(c, t["name"], x, 0, "5x7", t["color"])
    label(c, t["score"], x, 8, "16x24_bold" if big else "10x16_bold", "white")
    if not big:
        label(c, t["stats"], x, 26, "4x5", "#BDD0DD")
    if t["ball"]:
        c.fill_circle(x + (28 if x > 96 else -28), 16, 1, t["color"])

def message(c, title, sub):
    label(c, title, 96, 4, "7x12", "#FFBD39")
    label(c, sub, 96, 21, "5x7", "#BDD0DD")

def board(c, ctx):
    c.fill("black")
    code = ctx.inputs.get("board", "").strip().lower()
    if not code:
        b = {"top":"Q4","center":"01:24","bottom":"DEMO","big":False,"times":[],
             "teams":[{"name":"FALCONS","score":"82","color":"#4ACEFF","stats":"F3  T2","ball":True},
                      {"name":"WOLVES","score":"79","color":"#FF6950","stats":"F4  T1","ball":False}]}
    else:
        if len(code) != 16:
            message(c, "CHECK CODE", "OPEN DISPLAY ON PHONE")
            return
        # Public free-text apps use 300s refresh. Private PNGs bypass this manifest.
        r = http.get("https://glancescoreboard.vercel.app/api/game", params={"code":code}, ttl_seconds=300)
        if r["status_code"] in [400,404]:
            message(c, "NO GAME", "CHECK DISPLAY CODE")
            return
        if r["status_code"] != 200:
            message(c, "OFFLINE", "CHECK CONNECTION")
            return
        b = r["json"]
        if not b or not b.get("teams"):
            message(c, "READY", "START A GAME")
            return
    side(c, 36, b["teams"][0], b["big"])
    side(c, 156, b["teams"][1], b["big"])
    for x in [64,127]:
        c.line(x, 2, x, 29, "#26343F")
    if b["times"]:
        label(c, "T"+b["times"][0], 75, 1, "4x5", "#BDD0DD")
        label(c, "T"+b["times"][1], 117, 1, "4x5", "#BDD0DD")
    label(c, b["top"], 96, 0, "5x7", "white")
    label(c, b["center"], 96, 8, "10x16", "#FFBD39")
    label(c, b["bottom"], 96, 26, "4x5", "#96A9B8")
