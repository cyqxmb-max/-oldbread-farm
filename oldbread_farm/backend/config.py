import os

USE_SQLITE = os.getenv("USE_SQLITE", "true").lower() in ("1", "true", "yes")

if USE_SQLITE:
    DATABASE_URL = "sqlite:///old_bread_farm.db"
else:
    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = int(os.getenv("DB_PORT", "3306"))
    DB_USER = os.getenv("DB_USER", "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_NAME = os.getenv("DB_NAME", "old_bread_farm")
    DATABASE_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}?charset=utf8mb4"

SECRET_KEY = os.getenv("SECRET_KEY", "old-bread-farm-secret-key-2024")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

FARM_REGIONS = [
    {"id": 1, "name": "晨雾田园区", "name_en": "Morning Mist Field", "color": "#D4E6B3"},
    {"id": 2, "name": "风车磨坊旁", "name_en": "Windmill Side", "color": "#E8D5A3"},
    {"id": 3, "name": "星光湖畔区", "name_en": "Starlight Lakeside", "color": "#B3D4E6"},
    {"id": 4, "name": "老面包的果园", "name_en": "Old Bread's Orchard", "color": "#E6C3B3"},
    {"id": 5, "name": "秘密隧道入口", "name_en": "Secret Tunnel", "color": "#C3B3E6"},
]

AVATAR_TYPES = ["兔子村民", "小熊村民", "狐狸村民", "经典农场主", "神秘稻草人", "猫咪旅人"]
PROFESSIONS = ["农夫", "牧羊人", "烘焙师", "园丁", "旅行商人", "吟游诗人"]

PROFESSION_PERKS = {
    "农夫": "每天可收获一次虚拟金币，用于装饰你的小房子",
    "牧羊人": "可领养一只小动物在房子周围漫步",
    "烘焙师": "能在面包工坊为他人制作虚拟礼物",
    "园丁": "可以给房子种植独特的植物装饰",
    "旅行商人": "定期收到来自远方的神秘包裹",
    "吟游诗人": "可在留言板发布带音乐的留言",
}

AVATAR_COLORS = {
    "兔子村民": 0xF5E6D3,
    "小熊村民": 0xC17B4E,
    "狐狸村民": 0xE87D2F,
    "经典农场主": 0x8B7355,
    "神秘稻草人": 0xC4A45A,
    "猫咪旅人": 0x9E9E9E,
}

DIFY_API_URL = "http://10.20.13.15/v1/workflows/run"
DIFY_API_KEY = "app-HMIDrZqeGP9fdWae1abKkcvo"


