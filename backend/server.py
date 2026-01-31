from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
from bson import ObjectId
import random
import math

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== VIDEO CATEGORIES ====================

VIDEO_CATEGORIES = {
    "animals": {"name": "Animals", "icon": "paw", "color": "#F59E0B"},
    "music": {"name": "Music & Dance", "icon": "musical-notes", "color": "#EC4899"},
    "comedy": {"name": "Funny", "icon": "happy", "color": "#10B981"},
    "science": {"name": "Science", "icon": "flask", "color": "#3B82F6"},
    "art": {"name": "Art & Crafts", "icon": "brush", "color": "#8B5CF6"},
    "nature": {"name": "Nature", "icon": "leaf", "color": "#059669"},
    "sports": {"name": "Sports", "icon": "football", "color": "#EF4444"},
    "stories": {"name": "Stories", "icon": "book", "color": "#6366F1"},
    "magic": {"name": "Magic Tricks", "icon": "sparkles", "color": "#F472B6"},
    "diy": {"name": "DIY Projects", "icon": "construct", "color": "#14B8A6"},
}

# Working sample videos (using reliable video sources)
SAMPLE_VIDEOS = [
    # Animals
    {"id": "v1", "title": "Cute Puppies Playing", "description": "Watch adorable puppies having fun!", "thumbnail": "https://picsum.photos/seed/puppy1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4", "duration": 15, "category": "animals", "tags": ["puppies", "cute", "dogs"], "grade_levels": ["pre-k", "k", "1", "2", "3"]},
    {"id": "v2", "title": "Baby Elephants Bath Time", "description": "Elephants splashing in the water", "thumbnail": "https://picsum.photos/seed/elephant1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4", "duration": 20, "category": "animals", "tags": ["elephants", "cute", "nature"], "grade_levels": ["pre-k", "k", "1", "2", "3", "4", "5"]},
    {"id": "v3", "title": "Funny Cat Fails", "description": "Cats being silly and hilarious", "thumbnail": "https://picsum.photos/seed/cat1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4", "duration": 25, "category": "animals", "tags": ["cats", "funny", "fails"], "grade_levels": ["pre-k", "k", "1", "2", "3", "4", "5", "6"]},
    
    # Music & Dance
    {"id": "v4", "title": "Kids Dance Challenge", "description": "Join the fun dance moves!", "thumbnail": "https://picsum.photos/seed/dance1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", "duration": 30, "category": "music", "tags": ["dance", "music", "fun"], "grade_levels": ["pre-k", "k", "1", "2", "3", "4", "5"]},
    {"id": "v5", "title": "ABC Song Remix", "description": "Learn letters with a catchy beat", "thumbnail": "https://picsum.photos/seed/music1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4", "duration": 22, "category": "music", "tags": ["abc", "learning", "song"], "grade_levels": ["pre-k", "k", "1"]},
    
    # Comedy/Funny
    {"id": "v6", "title": "Silly Face Challenge", "description": "Can you make these faces?", "thumbnail": "https://picsum.photos/seed/funny1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4", "duration": 18, "category": "comedy", "tags": ["funny", "challenge", "faces"], "grade_levels": ["pre-k", "k", "1", "2", "3", "4"]},
    {"id": "v7", "title": "Prank on Dad", "description": "Funny family pranks", "thumbnail": "https://picsum.photos/seed/prank1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4", "duration": 28, "category": "comedy", "tags": ["prank", "family", "funny"], "grade_levels": ["k", "1", "2", "3", "4", "5", "6"]},
    
    # Science
    {"id": "v8", "title": "Volcano Experiment", "description": "Make your own volcano!", "thumbnail": "https://picsum.photos/seed/science1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4", "duration": 35, "category": "science", "tags": ["experiment", "volcano", "science"], "grade_levels": ["1", "2", "3", "4", "5", "6"]},
    {"id": "v9", "title": "Rainbow in a Jar", "description": "Create beautiful rainbow layers", "thumbnail": "https://picsum.photos/seed/rainbow1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4", "duration": 40, "category": "science", "tags": ["experiment", "colors", "science"], "grade_levels": ["k", "1", "2", "3", "4", "5"]},
    
    # Art & Crafts
    {"id": "v10", "title": "Easy Paper Airplane", "description": "Best paper airplane ever!", "thumbnail": "https://picsum.photos/seed/art1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4", "duration": 20, "category": "art", "tags": ["paper", "craft", "airplane"], "grade_levels": ["k", "1", "2", "3", "4", "5", "6"]},
    {"id": "v11", "title": "Finger Painting Fun", "description": "Create art with your fingers", "thumbnail": "https://picsum.photos/seed/paint1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4", "duration": 25, "category": "art", "tags": ["painting", "art", "messy"], "grade_levels": ["pre-k", "k", "1", "2"]},
    
    # Nature
    {"id": "v12", "title": "Butterfly Garden", "description": "Beautiful butterflies flying", "thumbnail": "https://picsum.photos/seed/nature1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", "duration": 30, "category": "nature", "tags": ["butterflies", "garden", "nature"], "grade_levels": ["pre-k", "k", "1", "2", "3", "4"]},
    {"id": "v13", "title": "Ocean Waves Relaxing", "description": "Calm ocean sounds and views", "thumbnail": "https://picsum.photos/seed/ocean1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4", "duration": 45, "category": "nature", "tags": ["ocean", "relaxing", "waves"], "grade_levels": ["pre-k", "k", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]},
    
    # Sports
    {"id": "v14", "title": "Amazing Soccer Tricks", "description": "Learn cool soccer moves", "thumbnail": "https://picsum.photos/seed/soccer1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4", "duration": 35, "category": "sports", "tags": ["soccer", "tricks", "sports"], "grade_levels": ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]},
    {"id": "v15", "title": "Basketball Dunks Kids", "description": "Kids making amazing dunks", "thumbnail": "https://picsum.photos/seed/basketball1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4", "duration": 28, "category": "sports", "tags": ["basketball", "dunks", "sports"], "grade_levels": ["3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]},
    
    # Stories
    {"id": "v16", "title": "The Little Star Story", "description": "A magical bedtime story", "thumbnail": "https://picsum.photos/seed/story1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4", "duration": 50, "category": "stories", "tags": ["story", "bedtime", "magic"], "grade_levels": ["pre-k", "k", "1", "2", "3"]},
    {"id": "v17", "title": "Adventure in the Forest", "description": "Exciting forest adventure tale", "thumbnail": "https://picsum.photos/seed/forest1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", "duration": 55, "category": "stories", "tags": ["adventure", "forest", "story"], "grade_levels": ["1", "2", "3", "4", "5"]},
    
    # Magic
    {"id": "v18", "title": "Card Trick Tutorial", "description": "Easy magic card trick", "thumbnail": "https://picsum.photos/seed/magic1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4", "duration": 32, "category": "magic", "tags": ["magic", "cards", "trick"], "grade_levels": ["3", "4", "5", "6", "7", "8", "9"]},
    {"id": "v19", "title": "Disappearing Coin Trick", "description": "Make a coin vanish!", "thumbnail": "https://picsum.photos/seed/coin1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4", "duration": 25, "category": "magic", "tags": ["magic", "coin", "trick"], "grade_levels": ["2", "3", "4", "5", "6", "7", "8"]},
    
    # DIY
    {"id": "v20", "title": "Slime Recipe Easy", "description": "Make colorful slime at home", "thumbnail": "https://picsum.photos/seed/slime1/400/700", "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4", "duration": 38, "category": "diy", "tags": ["slime", "diy", "craft"], "grade_levels": ["1", "2", "3", "4", "5", "6"]},
]

# ==================== CHALLENGE TEMPLATES ====================

PUZZLE_TEMPLATES = {
    "pre-k": [
        {"type": "match", "title": "Match the Animals", "description": "Match baby animals to their moms", "difficulty": "easy"},
        {"type": "count", "title": "Count the Stars", "description": "How many stars do you see?", "difficulty": "easy"},
        {"type": "color", "title": "Find the Color", "description": "Tap all the red things", "difficulty": "easy"},
    ],
    "k": [
        {"type": "sequence", "title": "What Comes Next?", "description": "Complete the pattern", "difficulty": "easy"},
        {"type": "match", "title": "Match the Shapes", "description": "Match shapes to their shadows", "difficulty": "easy"},
        {"type": "spot", "title": "Spot the Difference", "description": "Find 3 differences", "difficulty": "medium"},
    ],
    "1-2": [
        {"type": "math", "title": "Quick Math", "description": "Solve simple addition", "difficulty": "easy"},
        {"type": "word", "title": "Word Builder", "description": "Arrange letters to make a word", "difficulty": "medium"},
        {"type": "maze", "title": "Help the Bunny", "description": "Guide bunny to the carrot", "difficulty": "easy"},
    ],
    "3-5": [
        {"type": "math", "title": "Math Challenge", "description": "Multiplication & division", "difficulty": "medium"},
        {"type": "logic", "title": "Logic Puzzle", "description": "Figure out the pattern", "difficulty": "medium"},
        {"type": "memory", "title": "Memory Match", "description": "Match pairs of cards", "difficulty": "medium"},
    ],
    "6-8": [
        {"type": "math", "title": "Algebra Quest", "description": "Solve for X", "difficulty": "medium"},
        {"type": "word", "title": "Word Scramble", "description": "Unscramble the words", "difficulty": "medium"},
        {"type": "logic", "title": "Brain Teaser", "description": "Solve the riddle", "difficulty": "hard"},
    ],
    "9-12": [
        {"type": "math", "title": "Advanced Math", "description": "Complex equations", "difficulty": "hard"},
        {"type": "logic", "title": "Critical Thinking", "description": "Analyze and solve", "difficulty": "hard"},
        {"type": "trivia", "title": "Knowledge Quiz", "description": "Test your knowledge", "difficulty": "hard"},
    ],
}

# ==================== MODELS ====================

class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    avatar: str = "bear"
    age: int
    grade: str
    theme: str = "ocean"
    preferred_categories: List[str] = []
    video_settings: Dict[str, Any] = Field(default_factory=lambda: {
        "short_video_limit": 5,
        "long_video_limit": 3,
    })
    statistics: Dict[str, Any] = Field(default_factory=lambda: {
        "total_videos_watched": 0,
        "total_quizzes_taken": 0,
        "correct_answers": 0,
        "total_answers": 0,
        "streak_days": 0,
        "last_active_date": None,
        "total_time_watched": 0,
    })
    # Engagement tracking per category
    engagement: Dict[str, Dict[str, Any]] = Field(default_factory=dict)
    medals: List[Dict[str, Any]] = []
    store_purchases: List[str] = []
    coins: int = 100
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserProfileCreate(BaseModel):
    name: str
    age: int
    grade: str
    avatar: str = "bear"
    theme: str = "ocean"
    preferred_categories: List[str] = []

class EngagementUpdate(BaseModel):
    video_id: str
    category: str
    watch_time: int  # seconds watched
    completed: bool
    liked: bool = False
    replayed: bool = False

class ChallengeResult(BaseModel):
    user_id: str
    challenge_type: str
    score: int
    max_score: int
    time_taken: int  # seconds

# ==================== RECOMMENDATION ALGORITHM ====================

async def calculate_category_scores(user_id: str) -> Dict[str, float]:
    """Calculate recommendation scores for each category based on engagement"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        return {cat: 1.0 for cat in VIDEO_CATEGORIES.keys()}
    
    engagement = user.get("engagement", {})
    scores = {}
    
    for category in VIDEO_CATEGORIES.keys():
        cat_data = engagement.get(category, {})
        
        # Factors for scoring (TikTok-like algorithm)
        watch_time = cat_data.get("total_watch_time", 0)
        likes = cat_data.get("likes", 0)
        replays = cat_data.get("replays", 0)
        completions = cat_data.get("completions", 0)
        views = cat_data.get("views", 1)  # Avoid division by zero
        
        # Weighted score calculation
        completion_rate = completions / views if views > 0 else 0.5
        engagement_score = (
            (watch_time * 0.3) +           # Time spent watching
            (likes * 50) +                  # Likes are strong signals
            (replays * 30) +                # Replays show high interest
            (completion_rate * 100)         # Completion rate matters
        )
        
        # Add some randomness for discovery (10%)
        discovery_factor = random.uniform(0.9, 1.1)
        
        scores[category] = max(engagement_score * discovery_factor, 1.0)
    
    return scores

async def get_recommended_videos(user_id: str, limit: int = 20) -> List[Dict]:
    """Get videos ranked by recommendation algorithm"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        return []
    
    grade = user.get("grade", "k")
    preferred_cats = user.get("preferred_categories", [])
    
    # Get all videos for user's grade
    all_videos = await db.videos.find({
        "grade_levels": grade
    }).to_list(100)
    
    if not all_videos:
        # Seed videos if empty
        await db.videos.insert_many(SAMPLE_VIDEOS)
        all_videos = await db.videos.find({
            "grade_levels": grade
        }).to_list(100)
    
    # Calculate category scores
    category_scores = await calculate_category_scores(user_id)
    
    # Boost preferred categories
    for cat in preferred_cats:
        if cat in category_scores:
            category_scores[cat] *= 1.5
    
    # Score each video
    scored_videos = []
    for video in all_videos:
        video.pop("_id", None)
        category = video.get("category", "comedy")
        base_score = category_scores.get(category, 1.0)
        
        # Add variety - penalize recently watched
        user_engagement = user.get("engagement", {}).get(category, {})
        watched_ids = user_engagement.get("watched_ids", [])
        if video["id"] in watched_ids:
            base_score *= 0.5  # Reduce score for already watched
        
        video["recommendation_score"] = base_score
        scored_videos.append(video)
    
    # Sort by score with some randomness
    scored_videos.sort(key=lambda x: x["recommendation_score"] * random.uniform(0.8, 1.2), reverse=True)
    
    return scored_videos[:limit]

# ==================== API ENDPOINTS ====================

@api_router.get("/")
async def root():
    return {"message": "EduKids API - Educational Video Platform for Kids"}

@api_router.get("/categories")
async def get_categories():
    """Get all video categories"""
    return [{"id": k, **v} for k, v in VIDEO_CATEGORIES.items()]

@api_router.post("/users", response_model=dict)
async def create_user(user_data: UserProfileCreate):
    """Create a new user profile"""
    user = UserProfile(
        name=user_data.name,
        age=user_data.age,
        grade=user_data.grade,
        avatar=user_data.avatar,
        theme=user_data.theme,
        preferred_categories=user_data.preferred_categories,
    )
    
    await db.users.insert_one(user.dict())
    return user.dict()

@api_router.get("/users/{user_id}", response_model=dict)
async def get_user(user_id: str):
    """Get user profile by ID"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.pop("_id", None)
    return user

@api_router.put("/users/{user_id}", response_model=dict)
async def update_user(user_id: str, update_data: dict):
    """Update user profile"""
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    user = await db.users.find_one({"id": user_id})
    user.pop("_id", None)
    return user

@api_router.put("/users/{user_id}/preferences")
async def update_preferences(user_id: str, categories: List[str]):
    """Update user's preferred video categories"""
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"preferred_categories": categories}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"success": True, "preferred_categories": categories}

# Video Endpoints
@api_router.get("/videos/feed/{user_id}")
async def get_video_feed(user_id: str, limit: int = 20):
    """Get personalized video feed based on recommendation algorithm"""
    videos = await get_recommended_videos(user_id, limit)
    return videos

@api_router.get("/videos")
async def get_videos(grade: Optional[str] = None, category: Optional[str] = None):
    """Get videos filtered by grade and/or category"""
    count = await db.videos.count_documents({})
    if count == 0:
        await db.videos.insert_many(SAMPLE_VIDEOS)
    
    query = {}
    if grade:
        query["grade_levels"] = grade
    if category:
        query["category"] = category
    
    videos = await db.videos.find(query).to_list(100)
    for video in videos:
        video.pop("_id", None)
    return videos

@api_router.post("/videos/engagement")
async def track_engagement(engagement: EngagementUpdate, user_id: str):
    """Track user engagement with a video"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    category = engagement.category
    current_engagement = user.get("engagement", {})
    cat_engagement = current_engagement.get(category, {
        "total_watch_time": 0,
        "likes": 0,
        "replays": 0,
        "completions": 0,
        "views": 0,
        "watched_ids": []
    })
    
    # Update engagement metrics
    cat_engagement["total_watch_time"] += engagement.watch_time
    cat_engagement["views"] += 1
    
    if engagement.completed:
        cat_engagement["completions"] += 1
    if engagement.liked:
        cat_engagement["likes"] += 1
    if engagement.replayed:
        cat_engagement["replays"] += 1
    
    if engagement.video_id not in cat_engagement.get("watched_ids", []):
        cat_engagement.setdefault("watched_ids", []).append(engagement.video_id)
    
    current_engagement[category] = cat_engagement
    
    # Update user statistics
    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {f"engagement.{category}": cat_engagement},
            "$inc": {
                "statistics.total_videos_watched": 1 if engagement.completed else 0,
                "statistics.total_time_watched": engagement.watch_time
            }
        }
    )
    
    return {"success": True, "engagement": cat_engagement}

# Challenge Endpoints
@api_router.get("/challenge/{user_id}")
async def get_challenge(user_id: str):
    """Get an appropriate challenge based on user's grade"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    grade = user.get("grade", "k")
    
    # Map grade to puzzle category
    if grade in ["pre-k"]:
        puzzle_grade = "pre-k"
    elif grade in ["k"]:
        puzzle_grade = "k"
    elif grade in ["1", "2"]:
        puzzle_grade = "1-2"
    elif grade in ["3", "4", "5"]:
        puzzle_grade = "3-5"
    elif grade in ["6", "7", "8"]:
        puzzle_grade = "6-8"
    else:
        puzzle_grade = "9-12"
    
    templates = PUZZLE_TEMPLATES.get(puzzle_grade, PUZZLE_TEMPLATES["k"])
    selected = random.choice(templates)
    
    # Generate challenge content based on type
    challenge = {
        "id": str(uuid.uuid4()),
        "type": selected["type"],
        "title": selected["title"],
        "description": selected["description"],
        "difficulty": selected["difficulty"],
        "grade_level": puzzle_grade,
        "content": generate_challenge_content(selected["type"], puzzle_grade),
        "time_limit": 60 if selected["difficulty"] == "easy" else (90 if selected["difficulty"] == "medium" else 120),
        "points": 10 if selected["difficulty"] == "easy" else (20 if selected["difficulty"] == "medium" else 30),
    }
    
    return challenge

def generate_challenge_content(challenge_type: str, grade_level: str) -> Dict:
    """Generate challenge content based on type and grade"""
    
    if challenge_type == "match":
        if grade_level == "pre-k":
            items = [
                {"id": "1", "text": "🐕", "match": "Dog"},
                {"id": "2", "text": "🐈", "match": "Cat"},
                {"id": "3", "text": "🐘", "match": "Elephant"},
                {"id": "4", "text": "🦁", "match": "Lion"},
            ]
        else:
            items = [
                {"id": "1", "text": "🔴", "match": "Circle"},
                {"id": "2", "text": "🟦", "match": "Square"},
                {"id": "3", "text": "🔺", "match": "Triangle"},
                {"id": "4", "text": "⬟", "match": "Pentagon"},
            ]
        random.shuffle(items)
        return {"items": items, "instruction": "Match the items!"}
    
    elif challenge_type == "count":
        count = random.randint(1, 5)
        emoji = random.choice(["⭐", "🌟", "🍎", "🌸", "🦋"])
        return {
            "display": emoji * count,
            "question": f"How many {emoji} do you see?",
            "options": [str(i) for i in range(1, 6)],
            "correct": str(count)
        }
    
    elif challenge_type == "color":
        colors = {
            "red": ["🍎", "🌹", "❤️", "🍓"],
            "blue": ["🫐", "💙", "🌊", "🦋"],
            "green": ["🥒", "🌲", "💚", "🥦"],
            "yellow": ["🌟", "🌻", "💛", "🍋"],
        }
        target_color = random.choice(list(colors.keys()))
        all_items = []
        for color, items in colors.items():
            for item in items[:2]:
                all_items.append({"emoji": item, "color": color})
        random.shuffle(all_items)
        return {
            "items": all_items,
            "target_color": target_color,
            "instruction": f"Tap all the {target_color} items!"
        }
    
    elif challenge_type == "math":
        if grade_level in ["1-2"]:
            a, b = random.randint(1, 10), random.randint(1, 10)
            op = "+"
            answer = a + b
        elif grade_level in ["3-5"]:
            a, b = random.randint(2, 12), random.randint(2, 12)
            op = random.choice(["×", "+", "-"])
            if op == "×":
                answer = a * b
            elif op == "+":
                answer = a + b
            else:
                if a < b:
                    a, b = b, a
                answer = a - b
        else:
            a = random.randint(2, 20)
            b = random.randint(2, 10)
            op = random.choice(["×", "÷", "+", "-"])
            if op == "×":
                answer = a * b
            elif op == "÷":
                answer = a
                a = a * b  # Make sure it divides evenly
            elif op == "+":
                answer = a + b
            else:
                if a < b:
                    a, b = b, a
                answer = a - b
        
        wrong_answers = set()
        while len(wrong_answers) < 3:
            wrong = answer + random.randint(-5, 5)
            if wrong != answer and wrong > 0:
                wrong_answers.add(wrong)
        
        options = list(wrong_answers) + [answer]
        random.shuffle(options)
        
        return {
            "question": f"{a} {op} {b} = ?",
            "options": [str(o) for o in options],
            "correct": str(answer)
        }
    
    elif challenge_type == "sequence":
        patterns = [
            {"seq": ["🔴", "🔵", "🔴", "🔵"], "next": "🔴", "options": ["🔴", "🟢", "🔵"]},
            {"seq": ["1", "2", "3", "4"], "next": "5", "options": ["5", "6", "4"]},
            {"seq": ["A", "B", "C", "D"], "next": "E", "options": ["E", "F", "A"]},
            {"seq": ["🌙", "⭐", "🌙", "⭐"], "next": "🌙", "options": ["🌙", "☀️", "⭐"]},
        ]
        pattern = random.choice(patterns)
        return {
            "sequence": pattern["seq"],
            "question": "What comes next?",
            "options": pattern["options"],
            "correct": pattern["next"]
        }
    
    elif challenge_type == "memory":
        emojis = ["🍎", "🍌", "🍇", "🍊", "🍓", "🥝", "🍑", "🍒"]
        selected = random.sample(emojis, 4)
        cards = selected + selected  # Create pairs
        random.shuffle(cards)
        return {
            "cards": [{"id": i, "emoji": e, "flipped": False} for i, e in enumerate(cards)],
            "instruction": "Match all the pairs!"
        }
    
    elif challenge_type == "word":
        words = {
            "1-2": ["CAT", "DOG", "SUN", "FUN", "RUN"],
            "3-5": ["HAPPY", "MUSIC", "DANCE", "SMILE"],
            "6-8": ["SCIENCE", "AWESOME", "LEARNING"],
        }
        word_list = words.get(grade_level, words["3-5"])
        word = random.choice(word_list)
        scrambled = list(word)
        random.shuffle(scrambled)
        return {
            "scrambled": "".join(scrambled),
            "word_length": len(word),
            "hint": f"A {len(word)}-letter word",
            "correct": word
        }
    
    elif challenge_type == "logic":
        riddles = [
            {"q": "I have hands but can't clap. What am I?", "a": "Clock", "opts": ["Clock", "Tree", "Book"]},
            {"q": "What has keys but no locks?", "a": "Piano", "opts": ["Piano", "Door", "Car"]},
            {"q": "What gets wetter the more it dries?", "a": "Towel", "opts": ["Towel", "Sun", "Fire"]},
        ]
        riddle = random.choice(riddles)
        return {
            "question": riddle["q"],
            "options": riddle["opts"],
            "correct": riddle["a"]
        }
    
    # Default fallback
    return {
        "question": "What is 1 + 1?",
        "options": ["1", "2", "3", "4"],
        "correct": "2"
    }

@api_router.post("/challenge/submit")
async def submit_challenge(result: ChallengeResult):
    """Submit challenge result"""
    user = await db.users.find_one({"id": result.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Calculate coins earned
    accuracy = result.score / result.max_score if result.max_score > 0 else 0
    base_coins = 10
    bonus = int(accuracy * 20)  # Up to 20 bonus coins for perfect score
    time_bonus = max(0, 5 - (result.time_taken // 30))  # Bonus for quick completion
    total_coins = base_coins + bonus + time_bonus
    
    # Update user stats
    await db.users.update_one(
        {"id": result.user_id},
        {
            "$inc": {
                "coins": total_coins,
                "statistics.total_quizzes_taken": 1,
                "statistics.correct_answers": result.score,
                "statistics.total_answers": result.max_score,
            }
        }
    )
    
    return {
        "success": True,
        "coins_earned": total_coins,
        "accuracy": round(accuracy * 100),
        "breakdown": {
            "base": base_coins,
            "accuracy_bonus": bonus,
            "time_bonus": time_bonus
        }
    }

# Statistics
@api_router.get("/statistics/{user_id}")
async def get_user_statistics(user_id: str):
    """Get detailed statistics for a user"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    stats = user.get("statistics", {})
    engagement = user.get("engagement", {})
    
    # Calculate category stats
    category_stats = []
    for cat_id, cat_data in engagement.items():
        if cat_id in VIDEO_CATEGORIES:
            category_stats.append({
                "category": cat_id,
                "name": VIDEO_CATEGORIES[cat_id]["name"],
                "watch_time": cat_data.get("total_watch_time", 0),
                "likes": cat_data.get("likes", 0),
                "views": cat_data.get("views", 0),
            })
    
    category_stats.sort(key=lambda x: x["watch_time"], reverse=True)
    
    return {
        "total_videos_watched": stats.get("total_videos_watched", 0),
        "total_quizzes_taken": stats.get("total_quizzes_taken", 0),
        "correct_answers": stats.get("correct_answers", 0),
        "total_answers": stats.get("total_answers", 0),
        "total_time_watched_minutes": round(stats.get("total_time_watched", 0) / 60),
        "coins": user.get("coins", 0),
        "favorite_categories": category_stats[:3],
        "all_category_stats": category_stats,
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
