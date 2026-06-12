from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import random
import math
import os
import json
import urllib.request

from database import get_db, init_db, SessionLocal, engine
from models import User, House, Message, Bulletin, Achievement, Milestone, ButlerChat, GardenCollection, FruitTree, BackpackItem
from schemas import (
    UserRegister, UserLogin, UserOut, UserUpdate,
    HouseOut, FarmState, MessageCreate, MessageOut,
    BulletinCreate, BulletinOut, ButlerChatRequest, ButlerChatOut,
    AchievementOut, TokenResponse
)
from config import (
    SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES,
    FARM_REGIONS, AVATAR_TYPES, PROFESSIONS, PROFESSION_PERKS,
    AVATAR_COLORS, DIFY_API_URL, DIFY_API_KEY
)

app = FastAPI(title="老面包的农场", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login", auto_error=False)


@app.on_event("startup")
def startup():
    init_db()
    db = SessionLocal()
    try:
        import config as cfg
        if db.query(User).count() == 0:
            pass
    finally:
        db.close()


def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    if token is None:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            return None
        user = db.query(User).filter(User.id == int(user_id)).first()
        return user
    except JWTError:
        return None


def require_user(current_user=Depends(get_current_user)):
    if current_user is None:
        raise HTTPException(status_code=401, detail="请先登录")
    return current_user


def get_house_style(house_number):
    styles = ['温馨小木屋', '红砖小屋', '白墙蓝顶', '带烟囱的石屋', '蘑菇小屋', '童话塔楼', '带小花园的农舍']
    return styles[(house_number - 1) % len(styles)]


def get_region_for_number(house_number):
    if house_number == 1:
        return FARM_REGIONS[0]["name"]
    elif house_number == 2:
        return FARM_REGIONS[1]["name"]
    elif house_number == 3:
        return FARM_REGIONS[2]["name"]
    else:
        return FARM_REGIONS[3]["name"] if house_number % 2 == 1 else FARM_REGIONS[4]["name"]


def generate_house_position(house_number, region_idx):
    rng = random.Random(house_number * 9973)
    region_centers = [
        {"x": -15, "z": -15},
        {"x": 15, "z": -15},
        {"x": 0, "z": 15},
        {"x": -25, "z": 10},
        {"x": 25, "z": 10},
    ]
    center = region_centers[min(region_idx, 4)]
    angle = rng.uniform(0, 2 * math.pi)
    radius = 4 + rng.uniform(0, 10)
    x = center["x"] + radius * math.cos(angle)
    z = center["z"] + radius * math.sin(angle)
    jitter_x = rng.uniform(-2, 2)
    jitter_z = rng.uniform(-2, 2)
    return round(x + jitter_x, 1), round(z + jitter_z, 1)


def call_dify_workflow(user_msg: str, username: str) -> str:
    try:
        payload = json.dumps({
            "inputs": {"need": user_msg},
            "response_mode": "blocking",
            "user": username,
        }).encode("utf-8")
        req = urllib.request.Request(
            DIFY_API_URL,
            data=payload,
            headers={
                "Authorization": f"Bearer {DIFY_API_KEY}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=120) as resp:
            result = json.loads(resp.read().decode("utf-8"))
            text = result.get("data", {}).get("outputs", {}).get("text", "")
            import re
            text = re.sub(r'<think>.*?</think>\s*', '', text, flags=re.DOTALL)
            return text.strip() or "嗯...老面包正在烤面包，请稍后再来聊~ 🍞"
    except Exception as e:
        print(f"[Butler] Dify API error: {e}")
        return "嗯...Dify工作流似乎还在睡梦中，请先确认API服务已启动~ 🍞"


@app.post("/api/register", response_model=TokenResponse)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(status_code=400, detail="用户名已存在")

    if user_data.avatar_type not in AVATAR_TYPES:
        raise HTTPException(status_code=400, detail="无效的形象选择")
    if user_data.profession not in PROFESSIONS:
        raise HTTPException(status_code=400, detail="无效的职业选择")

    total_users = db.query(func.count(User.id)).scalar()
    house_number = total_users + 1

    user = User(
        username=user_data.username,
        password_hash=pwd_context.hash(user_data.password),
        avatar_type=user_data.avatar_type,
        profession=user_data.profession,
        motto=user_data.motto or "",
        status_message="今天也是元气满满的一天~",
        gold=100,
        house_number=house_number,
        region=get_region_for_number(house_number),
        is_active=True,
        last_online=datetime.utcnow(),
    )
    db.add(user)
    db.flush()

    region_idx = next((i for i, r in enumerate(FARM_REGIONS) if r["name"] == user.region), 0)
    pos_x, pos_z = generate_house_position(house_number, region_idx)

    house = House(
        user_id=user.id,
        house_number=house_number,
        region=user.region,
        house_style=get_house_style(house_number),
        glow_intensity=0.5,
        pos_x=pos_x,
        pos_z=pos_z,
    )
    db.add(house)

    achievement = Achievement(
        user_id=user.id,
        achievement_key="first_join",
        achievement_name="第一铲土",
        description="欢迎来到老面包的农场！你是这片土地的新伙伴。",
    )
    db.add(achievement)

    garden_col = GardenCollection(user_id=user.id, fragment_count=0, has_visited=False)
    db.add(garden_col)

    milestones_to_create = []
    new_count = total_users + 1
    milestone_defs = [
        (1, "users_1", "第一盏灯被点亮了！老面包的农场迎来了第一位居民~ 🏠"),
        (3, "users_3", "农场已经有3位邻居了！小屋之间飘起了炊烟。"),
        (7, "users_7", "7位居民齐聚农场！麦田里传来了欢笑声~ 🌾"),
        (10, "users_10", "农场迎来第10位居民！感恩花瓣雨降临~ 🌸"),
        (50, "users_50", "农场已有50位居民！晨雾中传来丰收的号角~ 🎺"),
    ]
    for count, mtype, desc in milestone_defs:
        if new_count >= count and not db.query(Milestone).filter(Milestone.milestone_type == mtype).first():
            milestones_to_create.append(Milestone(milestone_type=mtype, description=desc, user_count=count))
    for m in milestones_to_create:
        db.add(m)

    db.commit()
    db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(access_token=access_token, user=UserOut.model_validate(user))


@app.post("/api/login", response_model=TokenResponse)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not pwd_context.verify(form_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    user.last_online = datetime.utcnow()
    user.is_active = True
    db.commit()
    db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(access_token=access_token, user=UserOut.model_validate(user))


@app.get("/api/farm/state")
def get_farm_state(db: Session = Depends(get_db)):
    total = db.query(func.count(User.id)).scalar()
    users = db.query(User).order_by(User.house_number).all()
    houses = db.query(House).order_by(House.house_number).all()
    milestones = db.query(Milestone).order_by(Milestone.reached_at.desc()).all()

    return FarmState(
        users=[UserOut.model_validate(u) for u in users],
        houses=[HouseOut.model_validate(h) for h in houses],
        total_users=total,
        milestones=[{
            "type": m.milestone_type,
            "description": m.description,
            "user_count": m.user_count,
            "reached_at": m.reached_at.isoformat() if m.reached_at else None,
        } for m in milestones],
    )


@app.get("/api/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    return [UserOut.model_validate(u) for u in db.query(User).order_by(User.house_number).all()]


@app.get("/api/users/{user_id}", response_model=UserOut)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return UserOut.model_validate(user)


@app.put("/api/users/me")
def update_user(
    data: UserUpdate,
    current_user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    if data.status_message is not None:
        current_user.status_message = data.status_message
    if data.motto is not None:
        current_user.motto = data.motto
    if data.gold is not None:
        current_user.gold = max(0, data.gold)
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@app.get("/api/achievements/{user_id}", response_model=list[AchievementOut])
def get_achievements(user_id: int, db: Session = Depends(get_db)):
    return [AchievementOut.model_validate(a) for a in
            db.query(Achievement).filter(Achievement.user_id == user_id).all()]


@app.post("/api/achievements/check")
def check_achievement(
    key: str,
    current_user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    if key == "first_message":
        msg_count = db.query(func.count(Message.id)).filter(
            Message.sender_id == current_user.id
        ).scalar()
        if msg_count >= 1 and not db.query(Achievement).filter(
            Achievement.user_id == current_user.id,
            Achievement.achievement_key == "first_message"
        ).first():
            ach = Achievement(
                user_id=current_user.id,
                achievement_key="first_message",
                achievement_name="第一铲土",
                description="在农场留下了第一条留言！",
            )
            db.add(ach)
            db.commit()
            return {"awarded": True, "name": "第一铲土"}
    return {"awarded": False}


@app.get("/api/messages", response_model=list[MessageOut])
def get_messages(msg_type: str = "public", db: Session = Depends(get_db)):
    return [MessageOut.model_validate(m) for m in
            db.query(Message).filter(Message.msg_type == msg_type)
            .order_by(Message.created_at.desc()).limit(50).all()]


@app.post("/api/messages", response_model=MessageOut)
def create_message(
    data: MessageCreate,
    current_user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    if not data.content or not data.content.strip():
        raise HTTPException(status_code=400, detail="留言内容不能为空")
    if len(data.content) > 500:
        raise HTTPException(status_code=400, detail="留言内容不能超过500字")

    msg = Message(
        sender_id=current_user.id,
        sender_name=current_user.username,
        content=data.content.strip(),
        msg_type=data.msg_type,
        target_user_id=data.target_user_id,
        sender_avatar=current_user.avatar_type,
        sender_profession=current_user.profession,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    msg_count = db.query(func.count(Message.id)).filter(
        Message.sender_id == current_user.id
    ).scalar()
    if msg_count == 1:
        existing = db.query(Achievement).filter(
            Achievement.user_id == current_user.id,
            Achievement.achievement_key == "first_message"
        ).first()
        if not existing:
            ach = Achievement(
                user_id=current_user.id,
                achievement_key="first_message",
                achievement_name="第一铲土",
                description="在农场留言板留下了第一条留言！",
            )
            db.add(ach)
            db.commit()

    return MessageOut.model_validate(msg)


@app.get("/api/bulletins", response_model=list[BulletinOut])
def get_bulletins(db: Session = Depends(get_db)):
    return [BulletinOut.model_validate(b) for b in
            db.query(Bulletin).order_by(Bulletin.created_at.desc()).limit(20).all()]


@app.post("/api/bulletins", response_model=BulletinOut)
def create_bulletin(data: BulletinCreate, db: Session = Depends(get_db)):
    bulletin = Bulletin(
        title=data.title,
        content=data.content,
        image_url=data.image_url,
        task_type=data.task_type,
    )
    db.add(bulletin)
    db.commit()
    db.refresh(bulletin)
    return BulletinOut.model_validate(bulletin)


@app.post("/api/butler/chat", response_model=ButlerChatOut)
def chat_with_butler(
    data: ButlerChatRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_msg = data.message.strip()
    reply = call_dify_workflow(user_msg, current_user.username if current_user else "访客")

    chat = ButlerChat(
        user_id=current_user.id if current_user else None,
        user_message=user_msg,
        butler_reply=reply,
    )
    db.add(chat)
    db.commit()

    return ButlerChatOut(user_message=user_msg, butler_reply=reply)


@app.get("/api/garden/status")
def garden_status(db: Session = Depends(get_db)):
    total = db.query(func.count(User.id)).scalar()
    status = "visible"

    if total >= 5:
        status = "fully_open"
        hint = "秘密花园已经完全开放！快去探索那片神秘的土地吧~ 🌸"
    elif total >= 2:
        status = "partially_open"
        hint = "花园的大门已经虚掩...你能看到里面透出的微光。收集齐7片'老面包的回忆碎片'就能进入！"
    elif total >= 1:
        status = "glimpse"
        hint = "你看到藤蔓深处的那扇古老的门...锁链似乎在松动。还需要更多朋友的力量来推开它。"
    else:
        status = "visible"
        hint = "农场深处有一扇被藤蔓缠绕的古老大门，那是老面包的秘密花园。当更多居民归来时，门就会打开...目前门锁紧闭，但你可以在门口许个愿。"

    return {
        "status": status,
        "total_users": total,
        "hint": hint,
        "requirements": {
            "glimpse": 1,
            "partially_open": 2,
            "fully_open": 5,
            "current": total,
        }
    }


@app.get("/api/orchard/trees")
def get_trees(db: Session = Depends(get_db)):
    trees = db.query(FruitTree).order_by(FruitTree.id).all()
    now = datetime.utcnow()
    result = []
    for t in trees:
        if t.last_harvest:
            elapsed = (now - t.last_harvest).total_seconds()
        else:
            elapsed = (now - (t.planted_at or now)).total_seconds()
        mature = elapsed >= 3600
        remaining = max(0, 3600 - int(elapsed))
        result.append({
            "id": t.id,
            "tree_type": t.tree_type,
            "harvest_count": t.harvest_count,
            "mature": mature,
            "remaining_seconds": remaining,
        })
    return result


@app.post("/api/orchard/harvest/{tree_id}")
def harvest_tree(
    tree_id: int,
    current_user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    tree = db.query(FruitTree).filter(FruitTree.id == tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="树不存在")
    now = datetime.utcnow()
    last = tree.last_harvest or tree.planted_at or now
    if (now - last).total_seconds() < 3600:
        remaining = 3600 - int((now - last).total_seconds())
        mins = remaining // 60
        secs = remaining % 60
        raise HTTPException(status_code=400, detail=f"还没成熟哦~ 还需 {mins}分{secs}秒")

    fruit_map = {"苹果": ("🍎", "苹果"), "橙子": ("🍊", "橙子"), "柠檬": ("🍋", "柠檬"), "樱桃": ("🍒", "樱桃")}
    emoji, name = fruit_map.get(tree.tree_type, ("🍎", tree.tree_type))

    tree.last_harvest = now
    tree.harvest_count += 1

    existing = db.query(BackpackItem).filter(
        BackpackItem.user_id == current_user.id,
        BackpackItem.item_type == tree.tree_type,
    ).first()
    if existing:
        existing.quantity += 1
    else:
        item = BackpackItem(user_id=current_user.id, item_type=tree.tree_type, item_name=name, emoji=emoji, quantity=1)
        db.add(item)

    current_user.gold += 10
    db.commit()
    return {"harvested": name, "emoji": emoji, "gold": 10}


@app.get("/api/backpack")
def get_backpack(
    current_user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    items = db.query(BackpackItem).filter(BackpackItem.user_id == current_user.id).all()
    return [{"id": i.id, "item_type": i.item_type, "item_name": i.item_name, "emoji": i.emoji, "quantity": i.quantity} for i in items]


@app.post("/api/house/fence")
def build_house_fence(
    current_user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    house = db.query(House).filter(House.user_id == current_user.id).first()
    if not house:
        raise HTTPException(status_code=404, detail="房子不存在")
    if house.has_fence:
        return {"built": False, "gold": current_user.gold}
    if current_user.gold < 100:
        raise HTTPException(status_code=400, detail="金币不足，建造围栏需要100金币")

    current_user.gold -= 100
    house.has_fence = True
    db.commit()
    return {"built": True, "gold": current_user.gold}


@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).scalar()
    total_messages = db.query(func.count(Message.id)).scalar()
    today_users = db.query(func.count(User.id)).filter(
        func.date(User.created_at) == func.date(func.now())
    ).scalar()
    region_counts = {}
    for region in FARM_REGIONS:
        cnt = db.query(func.count(User.id)).filter(
            User.region == region["name"]
        ).scalar()
        region_counts[region["name"]] = cnt

    top_users = db.query(User).order_by(User.house_number).limit(10).all()

    return {
        "total_users": total_users,
        "total_messages": total_messages,
        "today_new_users": today_users,
        "regions": region_counts,
        "pioneers": [{"username": u.username, "house_number": u.house_number,
                      "avatar_type": u.avatar_type, "created_at": u.created_at.isoformat()}
                      for u in top_users],
    }


FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")


@app.get("/")
async def root():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))


app.mount("/", StaticFiles(directory=FRONTEND_DIR), name="frontend")
