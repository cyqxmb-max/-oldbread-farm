from database import init_db, SessionLocal
from models import Bulletin, Milestone
from passlib.context import CryptContext
from datetime import datetime

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def seed_data():
    init_db()
    db = SessionLocal()

    try:
        bulletins = db.query(Bulletin).count()
        if bulletins == 0:
            db.add(Bulletin(
                title="欢迎来到老面包的农场！",
                content=(
                    "亲爱的朋友们，欢迎你们来到这片宁静的土地。\n\n"
                    "这里是老面包的农场——一个治愈系的轻社交世界。\n"
                    "每一次注册，都像是在宁静的乡村点亮一盏回家的灯。\n\n"
                    "**核心信念：每一间房子，都是一颗归来的心。**\n\n"
                    "在这里你可以：\n"
                    "- 🏠 拥有自己的小房子，随着农场壮大而进化\n"
                    "- 💬 在留言板与邻居们聊天\n"
                    "- 🌾 选择你的职业，解锁独特能力\n"
                    "- 🌙 欣赏昼夜交替和天气变化\n"
                    "- 🏆 收集成就徽章\n"
                    "- 🔍 探索老面包的秘密花园\n\n"
                    "老面包会一直在这里等你。欢迎回家。"
                ),
                task_type=None,
            ))
            db.add(Bulletin(