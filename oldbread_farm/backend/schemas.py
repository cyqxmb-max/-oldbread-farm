from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List


class UserRegister(BaseModel):
    username: str = Field(..., min_length=2, max_length=50)
    password: str = Field(..., min_length=4, max_length=100)
    avatar_type: str = Field(default="经典农场主")
    profession: str = Field(default="农夫")
    motto: Optional[str] = ""


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: int
    username: str
    avatar_type: str
    profession: str
    motto: str
    status_message: str
    gold: int
    house_number: Optional[int]
    region: str
    is_active: bool
    created_at: Optional[datetime]
    last_online: Optional[datetime]

    class Config:
        from_attributes = True


class HouseOut(BaseModel):
    id: int
    user_id: int
    house_number: int
    region: str
    house_style: str
    glow_intensity: float
    pos_x: float
    pos_z: float
    has_fence: bool
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class FarmState(BaseModel):
    users: List[UserOut]
    houses: List[HouseOut]
    total_users: int
    milestones: List[dict]


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=500)
    msg_type: str = Field(default="public")
    target_user_id: Optional[int] = None


class MessageOut(BaseModel):
    id: int
    sender_id: Optional[int]
    sender_name: str
    content: str
    msg_type: str
    sender_avatar: str
    sender_profession: str
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class BulletinCreate(BaseModel):
    title: str
    content: str
    image_url: Optional[str] = None
    task_type: Optional[str] = None


class BulletinOut(BaseModel):
    id: int
    title: str
    content: str
    image_url: Optional[str]
    task_type: Optional[str]
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class ButlerChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=500)


class ButlerChatOut(BaseModel):
    user_message: str
    butler_reply: str


class AchievementOut(BaseModel):
    id: int
    user_id: int
    achievement_key: str
    achievement_name: str
    description: str
    awarded_at: Optional[datetime]

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserUpdate(BaseModel):
    status_message: Optional[str] = None
    motto: Optional[str] = None
    gold: Optional[int] = None

