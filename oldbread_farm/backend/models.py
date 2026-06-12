from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Boolean, ForeignKey, Float
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
from config import USE_SQLITE

tz = not USE_SQLITE


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    avatar_type = Column(String(20), nullable=False, default="经典农场主")
    profession = Column(String(20), nullable=False, default="农夫")
    motto = Column(String(100), default="")
    status_message = Column(String(100), default="今天也是元气满满的一天~")
    gold = Column(Integer, default=100)
    house_number = Column(Integer, unique=True, nullable=True)
    region = Column(String(50), default="晨雾田园区")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=tz), server_default=func.now())
    last_online = Column(DateTime(timezone=tz), server_default=func.now(), onupdate=func.now())

    house = relationship("House", back_populates="user", uselist=False)
    achievements = relationship("Achievement", back_populates="user")
    garden_collections = relationship("GardenCollection", back_populates="user")


class House(Base):
    __tablename__ = "houses"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    house_number = Column(Integer, unique=True, nullable=False)
    region = Column(String(50), default="晨雾田园区")
    house_style = Column(String(20), default="温馨小木屋")
    glow_intensity = Column(Float, default=0.3)
    pos_x = Column(Float, default=0)
    pos_z = Column(Float, default=0)
    has_fence = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=tz), server_default=func.now())

    user = relationship("User", back_populates="house")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    sender_name = Column(String(50), nullable=False)
    content = Column(Text, nullable=False)
    msg_type = Column(String(20), default="public")
    target_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    sender_avatar = Column(String(20), default="经典农场主")
    sender_profession = Column(String(20), default="农夫")
    created_at = Column(DateTime(timezone=tz), server_default=func.now())


class Bulletin(Base):
    __tablename__ = "bulletins"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    image_url = Column(String(500), nullable=True)
    task_type = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=tz), server_default=func.now())


class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    achievement_key = Column(String(50), nullable=False)
    achievement_name = Column(String(100), nullable=False)
    description = Column(String(200), default="")
    awarded_at = Column(DateTime(timezone=tz), server_default=func.now())

    user = relationship("User", back_populates="achievements")


class Milestone(Base):
    __tablename__ = "milestones"

    id = Column(Integer, primary_key=True, autoincrement=True)
    milestone_type = Column(String(50), nullable=False)
    description = Column(String(300), nullable=False)
    user_count = Column(Integer, default=0)
    reached_at = Column(DateTime(timezone=tz), server_default=func.now())


class ButlerChat(Base):
    __tablename__ = "butler_chats"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_message = Column(Text, nullable=False)
    butler_reply = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=tz), server_default=func.now())


class GardenCollection(Base):
    __tablename__ = "garden_collections"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    fragment_count = Column(Integer, default=0)
    has_visited = Column(Boolean, default=False)
    visited_at = Column(DateTime(timezone=tz), nullable=True)

    user = relationship("User", back_populates="garden_collections")


class DollCollection(Base):
    __tablename__ = "doll_collections"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    doll_id = Column(Integer, nullable=False)
    collected_at = Column(DateTime(timezone=tz), server_default=func.now())

    user = relationship("User")


class FruitTree(Base):
    __tablename__ = "fruit_trees"

    id = Column(Integer, primary_key=True, autoincrement=True)
    tree_type = Column(String(20), nullable=False)
    planted_at = Column(DateTime(timezone=tz), server_default=func.now())
    last_harvest = Column(DateTime(timezone=tz), nullable=True)
    harvest_count = Column(Integer, default=0)


class BackpackItem(Base):
    __tablename__ = "backpack_items"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    item_type = Column(String(30), nullable=False)
    item_name = Column(String(50), nullable=False)
    emoji = Column(String(5), default="🍎")
    quantity = Column(Integer, default=1)
    obtained_at = Column(DateTime(timezone=tz), server_default=func.now())

    user = relationship("User")
