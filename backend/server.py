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
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    avatar: str = "bear"  # bear, cat, dog, lion, rabbit, elephant
    age: int
    grade: str  # pre-k, k, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12
    theme: str = "ocean"  # ocean, space, jungle, candy, rainbow
    selected_subjects: List[str] = []
    video_settings: Dict[str, Any] = Field(default_factory=lambda: {
        "short_video_limit": 5,  # videos under 30 sec
        "long_video_limit": 3,   # videos over 30 sec
    })
    statistics: Dict[str, Any] = Field(default_factory=lambda: {
        "total_videos_watched": 0,
        "total_quizzes_taken": 0,
        "correct_answers": 0,
        "total_answers": 0,
        "streak_days": 0,
        "last_active_date": None,
        "subjects_completed": [],
        "total_time_watched": 0,  # in seconds
    })
    medals: List[Dict[str, Any]] = []
    store_purchases: List[str] = []
    coins: int = 100  # Starting coins
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserProfileCreate(BaseModel):
    name: str
    age: int
    grade: str
    avatar: str = "bear"
    theme: str = "ocean"

class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    avatar: Optional[str] = None
    theme: Optional[str] = None
    grade: Optional[str] = None
    selected_subjects: Optional[List[str]] = None
    video_settings: Optional[Dict[str, Any]] = None

class Video(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    thumbnail: str
    video_url: str
    duration: int  # in seconds
    subject: str
    grade_levels: List[str]  # which grades this video is suitable for
    tags: List[str] = []
    view_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

class QuizQuestion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    options: List[str]
    correct_answer: int  # index of correct option
    explanation: str
    difficulty: str  # easy, medium, hard

class Quiz(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    video_ids: List[str]
    questions: List[QuizQuestion]
    grade: str
    subject: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class QuizSubmission(BaseModel):
    user_id: str
    quiz_id: str
    answers: List[int]  # user's answers (indexes)

class QuizResult(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    quiz_id: str
    score: int
    total_questions: int
    correct_answers: List[int]
    earned_coins: int
    earned_medals: List[Dict[str, Any]]
    created_at: datetime = Field(default_factory=datetime.utcnow)

class StoreItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    category: str  # theme, avatar, subject_pack, language
    price: int
    icon: str
    preview_image: str = ""
    unlock_content: Dict[str, Any] = {}
    grade_requirement: Optional[str] = None

class Medal(BaseModel):
    id: str
    name: str
    description: str
    icon: str
    tier: str  # bronze, silver, gold, platinum
    requirement_type: str  # videos_watched, correct_answers, streak, subject_mastery, quiz_perfect
    requirement_value: int
    points: int

class GenerateQuizRequest(BaseModel):
    user_id: str
    video_ids: List[str]

# ==================== GRADE & SUBJECT CONFIGURATION ====================

GRADE_SUBJECTS = {
    "pre-k": ["colors", "numbers", "shapes", "animals", "abc"],
    "k": ["reading_basics", "counting", "simple_math", "nature", "art_basics"],
    "1": ["reading", "math_add_sub", "science_intro", "art", "music"],
    "2": ["reading_fluency", "math_word_problems", "life_science", "social_studies"],
    "3": ["reading_comprehension", "multiplication", "earth_science", "geography"],
    "4": ["literature_intro", "division", "physical_science", "history_basics"],
    "5": ["literature", "fractions", "space_science", "us_history"],
    "6": ["pre_algebra", "biology_intro", "world_cultures", "writing"],
    "7": ["algebra_basics", "life_science_adv", "ancient_history", "creative_writing"],
    "8": ["algebra", "chemistry_intro", "us_government", "research_skills"],
    "9": ["algebra_2", "biology", "world_history", "english_lit"],
    "10": ["geometry", "chemistry", "economics_basics", "world_lit"],
    "11": ["pre_calculus", "physics", "us_history_adv", "american_lit"],
    "12": ["calculus_intro", "advanced_science", "government", "college_prep"],
}

SUBJECT_DISPLAY_NAMES = {
    "colors": "Colors",
    "numbers": "Numbers (1-10)",
    "shapes": "Shapes",
    "animals": "Animals",
    "abc": "ABCs",
    "reading_basics": "Reading Basics",
    "counting": "Counting",
    "simple_math": "Simple Math",
    "nature": "Nature",
    "art_basics": "Art Basics",
    "reading": "Reading",
    "math_add_sub": "Addition & Subtraction",
    "science_intro": "Science Introduction",
    "art": "Art",
    "music": "Music",
    "reading_fluency": "Reading Fluency",
    "math_word_problems": "Math Word Problems",
    "life_science": "Life Science",
    "social_studies": "Social Studies",
    "reading_comprehension": "Reading Comprehension",
    "multiplication": "Multiplication",
    "earth_science": "Earth Science",
    "geography": "Geography",
    "literature_intro": "Literature Introduction",
    "division": "Division",
    "physical_science": "Physical Science",
    "history_basics": "History Basics",
    "literature": "Literature",
    "fractions": "Fractions",
    "space_science": "Space Science",
    "us_history": "US History",
    "pre_algebra": "Pre-Algebra",
    "biology_intro": "Biology Introduction",
    "world_cultures": "World Cultures",
    "writing": "Writing",
    "algebra_basics": "Algebra Basics",
    "life_science_adv": "Advanced Life Science",
    "ancient_history": "Ancient History",
    "creative_writing": "Creative Writing",
    "algebra": "Algebra",
    "chemistry_intro": "Chemistry Introduction",
    "us_government": "US Government",
    "research_skills": "Research Skills",
    "algebra_2": "Algebra II",
    "biology": "Biology",
    "world_history": "World History",
    "english_lit": "English Literature",
    "geometry": "Geometry",
    "chemistry": "Chemistry",
    "economics_basics": "Economics Basics",
    "world_lit": "World Literature",
    "pre_calculus": "Pre-Calculus",
    "physics": "Physics",
    "us_history_adv": "Advanced US History",
    "american_lit": "American Literature",
    "calculus_intro": "Calculus Introduction",
    "advanced_science": "Advanced Science",
    "government": "Government",
    "college_prep": "College Prep",
}

# ==================== MEDAL DEFINITIONS ====================

MEDALS = [
    # Bronze Medals (Easy)
    {"id": "first_video", "name": "First Steps", "description": "Watch your first video", "icon": "play-circle", "tier": "bronze", "requirement_type": "videos_watched", "requirement_value": 1, "points": 10},
    {"id": "video_explorer_5", "name": "Video Explorer", "description": "Watch 5 videos", "icon": "film", "tier": "bronze", "requirement_type": "videos_watched", "requirement_value": 5, "points": 25},
    {"id": "first_quiz", "name": "Quiz Starter", "description": "Complete your first quiz", "icon": "help-circle", "tier": "bronze", "requirement_type": "quizzes_taken", "requirement_value": 1, "points": 15},
    {"id": "correct_5", "name": "Smart Cookie", "description": "Get 5 correct answers", "icon": "check-circle", "tier": "bronze", "requirement_type": "correct_answers", "requirement_value": 5, "points": 20},
    
    # Silver Medals (Medium)
    {"id": "video_fan_20", "name": "Video Fan", "description": "Watch 20 videos", "icon": "tv", "tier": "silver", "requirement_type": "videos_watched", "requirement_value": 20, "points": 50},
    {"id": "correct_25", "name": "Knowledge Seeker", "description": "Get 25 correct answers", "icon": "award", "tier": "silver", "requirement_type": "correct_answers", "requirement_value": 25, "points": 75},
    {"id": "streak_3", "name": "Three Day Streak", "description": "Use the app 3 days in a row", "icon": "zap", "tier": "silver", "requirement_type": "streak", "requirement_value": 3, "points": 60},
    {"id": "quiz_master_5", "name": "Quiz Enthusiast", "description": "Complete 5 quizzes", "icon": "clipboard", "tier": "silver", "requirement_type": "quizzes_taken", "requirement_value": 5, "points": 50},
    {"id": "perfect_quiz", "name": "Perfect Score", "description": "Get 100% on a quiz", "icon": "star", "tier": "silver", "requirement_type": "quiz_perfect", "requirement_value": 1, "points": 100},
    
    # Gold Medals (Hard)
    {"id": "video_champion_50", "name": "Video Champion", "description": "Watch 50 videos", "icon": "trophy", "tier": "gold", "requirement_type": "videos_watched", "requirement_value": 50, "points": 150},
    {"id": "correct_50", "name": "Wisdom Master", "description": "Get 50 correct answers", "icon": "book-open", "tier": "gold", "requirement_type": "correct_answers", "requirement_value": 50, "points": 200},
    {"id": "streak_7", "name": "Week Warrior", "description": "Use the app 7 days in a row", "icon": "calendar", "tier": "gold", "requirement_type": "streak", "requirement_value": 7, "points": 175},
    {"id": "subject_master", "name": "Subject Master", "description": "Complete all videos in a subject", "icon": "graduation-cap", "tier": "gold", "requirement_type": "subject_mastery", "requirement_value": 1, "points": 250},
    
    # Platinum Medals (Expert)
    {"id": "video_legend_100", "name": "Video Legend", "description": "Watch 100 videos", "icon": "crown", "tier": "platinum", "requirement_type": "videos_watched", "requirement_value": 100, "points": 500},
    {"id": "correct_100", "name": "Genius Level", "description": "Get 100 correct answers", "icon": "brain", "tier": "platinum", "requirement_type": "correct_answers", "requirement_value": 100, "points": 500},
    {"id": "streak_30", "name": "Monthly Champion", "description": "Use the app 30 days in a row", "icon": "flame", "tier": "platinum", "requirement_type": "streak", "requirement_value": 30, "points": 750},
    {"id": "perfect_5", "name": "Perfectionist", "description": "Get 100% on 5 quizzes", "icon": "gem", "tier": "platinum", "requirement_type": "quiz_perfect", "requirement_value": 5, "points": 600},
]

# ==================== MOCK DATA ====================

MOCK_VIDEOS = [
    # Pre-K Videos
    {"id": "v1", "title": "Learn Your Colors!", "description": "A fun journey through the rainbow of colors", "thumbnail": "https://picsum.photos/seed/colors1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 25, "subject": "colors", "grade_levels": ["pre-k"], "tags": ["colors", "rainbow", "fun"]},
    {"id": "v2", "title": "Counting 1 to 10", "description": "Count along with friendly animals", "thumbnail": "https://picsum.photos/seed/numbers1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 45, "subject": "numbers", "grade_levels": ["pre-k"], "tags": ["numbers", "counting", "animals"]},
    {"id": "v3", "title": "Amazing Shapes", "description": "Discover circles, squares, and triangles", "thumbnail": "https://picsum.photos/seed/shapes1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 30, "subject": "shapes", "grade_levels": ["pre-k"], "tags": ["shapes", "geometry", "fun"]},
    {"id": "v4", "title": "Zoo Animals Song", "description": "Sing along and learn about zoo animals", "thumbnail": "https://picsum.photos/seed/animals1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 20, "subject": "animals", "grade_levels": ["pre-k", "k"], "tags": ["animals", "zoo", "song"]},
    {"id": "v5", "title": "ABC Adventure", "description": "Learn the alphabet with fun characters", "thumbnail": "https://picsum.photos/seed/abc1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 55, "subject": "abc", "grade_levels": ["pre-k", "k"], "tags": ["alphabet", "letters", "phonics"]},
    
    # Kindergarten Videos
    {"id": "v6", "title": "Reading Fun: Cat on Mat", "description": "Simple reading with rhyming words", "thumbnail": "https://picsum.photos/seed/reading1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 40, "subject": "reading_basics", "grade_levels": ["k"], "tags": ["reading", "phonics", "rhymes"]},
    {"id": "v7", "title": "Nature Walk Adventure", "description": "Explore plants and trees around us", "thumbnail": "https://picsum.photos/seed/nature1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 35, "subject": "nature", "grade_levels": ["k", "1"], "tags": ["nature", "plants", "outdoors"]},
    
    # Elementary Videos (Grades 1-5)
    {"id": "v8", "title": "Addition Made Easy", "description": "Learn to add numbers with fun examples", "thumbnail": "https://picsum.photos/seed/math1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 50, "subject": "math_add_sub", "grade_levels": ["1", "2"], "tags": ["math", "addition", "numbers"]},
    {"id": "v9", "title": "Our Solar System", "description": "Journey through planets and stars", "thumbnail": "https://picsum.photos/seed/space1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 65, "subject": "space_science", "grade_levels": ["5", "6"], "tags": ["space", "planets", "science"]},
    {"id": "v10", "title": "Times Tables Fun", "description": "Master multiplication with catchy songs", "thumbnail": "https://picsum.photos/seed/multiply1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 28, "subject": "multiplication", "grade_levels": ["3", "4"], "tags": ["math", "multiplication", "tables"]},
    
    # Middle School Videos (Grades 6-8)
    {"id": "v11", "title": "Introduction to Algebra", "description": "Understanding variables and equations", "thumbnail": "https://picsum.photos/seed/algebra1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 75, "subject": "algebra_basics", "grade_levels": ["7", "8"], "tags": ["math", "algebra", "equations"]},
    {"id": "v12", "title": "Ancient Egypt Mysteries", "description": "Explore pyramids and pharaohs", "thumbnail": "https://picsum.photos/seed/history1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 60, "subject": "ancient_history", "grade_levels": ["7"], "tags": ["history", "egypt", "ancient"]},
    
    # High School Videos (Grades 9-12)
    {"id": "v13", "title": "Cell Biology Basics", "description": "Understanding cell structure and function", "thumbnail": "https://picsum.photos/seed/biology1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 80, "subject": "biology", "grade_levels": ["9", "10"], "tags": ["biology", "cells", "science"]},
    {"id": "v14", "title": "World War II Overview", "description": "Key events and turning points", "thumbnail": "https://picsum.photos/seed/ww2/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 90, "subject": "world_history", "grade_levels": ["10", "11"], "tags": ["history", "war", "world"]},
    {"id": "v15", "title": "Newton's Laws of Motion", "description": "Physics fundamentals explained simply", "thumbnail": "https://picsum.photos/seed/physics1/400/225", "video_url": "https://www.w3schools.com/html/mov_bbb.mp4", "duration": 70, "subject": "physics", "grade_levels": ["11", "12"], "tags": ["physics", "motion", "science"]},
]

STORE_ITEMS = [
    # Themes
    {"id": "s1", "name": "Space Theme", "description": "Explore the cosmos with starry backgrounds", "category": "theme", "price": 50, "icon": "rocket", "unlock_content": {"theme": "space"}},
    {"id": "s2", "name": "Jungle Theme", "description": "Adventure through the wild jungle", "category": "theme", "price": 50, "icon": "leaf", "unlock_content": {"theme": "jungle"}},
    {"id": "s3", "name": "Candy Theme", "description": "Sweet and colorful candy world", "category": "theme", "price": 75, "icon": "candy", "unlock_content": {"theme": "candy"}},
    {"id": "s4", "name": "Rainbow Theme", "description": "Bright and cheerful rainbow colors", "category": "theme", "price": 75, "icon": "rainbow", "unlock_content": {"theme": "rainbow"}},
    
    # Avatars
    {"id": "s5", "name": "Lion Avatar", "description": "Brave and mighty lion", "category": "avatar", "price": 30, "icon": "lion", "unlock_content": {"avatar": "lion"}},
    {"id": "s6", "name": "Elephant Avatar", "description": "Wise and gentle elephant", "category": "avatar", "price": 30, "icon": "elephant", "unlock_content": {"avatar": "elephant"}},
    {"id": "s7", "name": "Unicorn Avatar", "description": "Magical and sparkly unicorn", "category": "avatar", "price": 100, "icon": "unicorn", "unlock_content": {"avatar": "unicorn"}},
    {"id": "s8", "name": "Dragon Avatar", "description": "Powerful and cool dragon", "category": "avatar", "price": 150, "icon": "dragon", "unlock_content": {"avatar": "dragon"}},
    
    # Subject Packs
    {"id": "s9", "name": "Music Adventures", "description": "Learn about instruments and rhythm", "category": "subject_pack", "price": 100, "icon": "music", "unlock_content": {"subjects": ["music_theory", "instruments"]}},
    {"id": "s10", "name": "Art Explorer", "description": "Drawing, painting and creativity", "category": "subject_pack", "price": 100, "icon": "palette", "unlock_content": {"subjects": ["drawing", "painting"]}},
    {"id": "s11", "name": "Coding Basics", "description": "Introduction to programming", "category": "subject_pack", "price": 150, "icon": "code", "unlock_content": {"subjects": ["coding_intro", "logic"]}},
    
    # Languages
    {"id": "s12", "name": "Spanish for Kids", "description": "Learn basic Spanish", "category": "language", "price": 200, "icon": "globe", "unlock_content": {"languages": ["spanish"]}},
    {"id": "s13", "name": "French for Kids", "description": "Learn basic French", "category": "language", "price": 200, "icon": "globe", "unlock_content": {"languages": ["french"]}},
    {"id": "s14", "name": "Mandarin for Kids", "description": "Learn basic Mandarin Chinese", "category": "language", "price": 250, "icon": "globe", "unlock_content": {"languages": ["mandarin"]}},
]

# ==================== HELPER FUNCTIONS ====================

async def check_and_award_medals(user_id: str) -> List[Dict[str, Any]]:
    """Check if user has earned any new medals based on their statistics"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        return []
    
    new_medals = []
    current_medal_ids = [m["id"] for m in user.get("medals", [])]
    stats = user.get("statistics", {})
    
    for medal in MEDALS:
        if medal["id"] in current_medal_ids:
            continue
        
        earned = False
        req_type = medal["requirement_type"]
        req_value = medal["requirement_value"]
        
        if req_type == "videos_watched":
            earned = stats.get("total_videos_watched", 0) >= req_value
        elif req_type == "correct_answers":
            earned = stats.get("correct_answers", 0) >= req_value
        elif req_type == "quizzes_taken":
            earned = stats.get("total_quizzes_taken", 0) >= req_value
        elif req_type == "streak":
            earned = stats.get("streak_days", 0) >= req_value
        elif req_type == "quiz_perfect":
            # Check quiz results for perfect scores
            perfect_count = await db.quiz_results.count_documents({
                "user_id": user_id,
                "$expr": {"$eq": ["$score", "$total_questions"]}
            })
            earned = perfect_count >= req_value
        elif req_type == "subject_mastery":
            earned = len(stats.get("subjects_completed", [])) >= req_value
        
        if earned:
            medal_award = {
                "id": medal["id"],
                "name": medal["name"],
                "description": medal["description"],
                "icon": medal["icon"],
                "tier": medal["tier"],
                "earned_at": datetime.utcnow().isoformat()
            }
            new_medals.append(medal_award)
            
            # Update user with new medal and bonus coins
            await db.users.update_one(
                {"id": user_id},
                {
                    "$push": {"medals": medal_award},
                    "$inc": {"coins": medal["points"]}
                }
            )
    
    return new_medals

async def update_user_streak(user_id: str):
    """Update user's streak based on daily activity"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        return
    
    stats = user.get("statistics", {})
    last_active = stats.get("last_active_date")
    today = datetime.utcnow().date().isoformat()
    
    if last_active:
        from datetime import timedelta
        last_date = datetime.fromisoformat(last_active).date()
        today_date = datetime.utcnow().date()
        
        if last_date == today_date:
            # Same day, no change
            return
        elif (today_date - last_date).days == 1:
            # Consecutive day, increment streak
            await db.users.update_one(
                {"id": user_id},
                {
                    "$inc": {"statistics.streak_days": 1},
                    "$set": {"statistics.last_active_date": today}
                }
            )
        else:
            # Streak broken, reset to 1
            await db.users.update_one(
                {"id": user_id},
                {
                    "$set": {
                        "statistics.streak_days": 1,
                        "statistics.last_active_date": today
                    }
                }
            )
    else:
        # First activity
        await db.users.update_one(
            {"id": user_id},
            {
                "$set": {
                    "statistics.streak_days": 1,
                    "statistics.last_active_date": today
                }
            }
        )

# ==================== API ENDPOINTS ====================

@api_router.get("/")
async def root():
    return {"message": "EduKids API - Educational Video Platform for Kids"}

# User Profile Endpoints
@api_router.post("/users", response_model=dict)
async def create_user(user_data: UserProfileCreate):
    """Create a new user profile"""
    # Get subjects for grade
    grade_subjects = GRADE_SUBJECTS.get(user_data.grade, [])
    
    user = UserProfile(
        name=user_data.name,
        age=user_data.age,
        grade=user_data.grade,
        avatar=user_data.avatar,
        theme=user_data.theme,
        selected_subjects=grade_subjects[:3] if grade_subjects else [],  # Select first 3 subjects by default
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
async def update_user(user_id: str, update_data: UserProfileUpdate):
    """Update user profile"""
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    if not update_dict:
        raise HTTPException(status_code=400, detail="No update data provided")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    user = await db.users.find_one({"id": user_id})
    user.pop("_id", None)
    return user

@api_router.get("/users", response_model=List[dict])
async def get_all_users():
    """Get all user profiles"""
    users = await db.users.find().to_list(100)
    for user in users:
        user.pop("_id", None)
    return users

# Grade and Subject Endpoints
@api_router.get("/grades")
async def get_grades():
    """Get all available grades with their subjects"""
    grades = []
    grade_order = ["pre-k", "k"] + [str(i) for i in range(1, 13)]
    
    for grade in grade_order:
        if grade in GRADE_SUBJECTS:
            subjects = [
                {
                    "id": s,
                    "name": SUBJECT_DISPLAY_NAMES.get(s, s.replace("_", " ").title())
                }
                for s in GRADE_SUBJECTS[grade]
            ]
            grades.append({
                "id": grade,
                "name": f"Grade {grade.upper()}" if grade in ["pre-k", "k"] else f"Grade {grade}",
                "subjects": subjects
            })
    
    return grades

@api_router.get("/subjects/{grade}")
async def get_subjects_for_grade(grade: str):
    """Get subjects available for a specific grade"""
    if grade not in GRADE_SUBJECTS:
        raise HTTPException(status_code=404, detail="Grade not found")
    
    subjects = [
        {
            "id": s,
            "name": SUBJECT_DISPLAY_NAMES.get(s, s.replace("_", " ").title())
        }
        for s in GRADE_SUBJECTS[grade]
    ]
    return subjects

# Video Endpoints
@api_router.get("/videos", response_model=List[dict])
async def get_videos(grade: Optional[str] = None, subject: Optional[str] = None):
    """Get videos filtered by grade and/or subject"""
    # First check if we have videos in database, if not, seed mock data
    count = await db.videos.count_documents({})
    if count == 0:
        await db.videos.insert_many(MOCK_VIDEOS)
    
    query = {}
    if grade:
        query["grade_levels"] = grade
    if subject:
        query["subject"] = subject
    
    videos = await db.videos.find(query).to_list(100)
    for video in videos:
        video.pop("_id", None)
    return videos

@api_router.get("/videos/{video_id}", response_model=dict)
async def get_video(video_id: str):
    """Get a specific video by ID"""
    video = await db.videos.find_one({"id": video_id})
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    video.pop("_id", None)
    return video

@api_router.post("/videos/{video_id}/watch")
async def record_video_watch(video_id: str, user_id: str):
    """Record that a user watched a video"""
    # Update video view count
    await db.videos.update_one(
        {"id": video_id},
        {"$inc": {"view_count": 1}}
    )
    
    # Get video duration
    video = await db.videos.find_one({"id": video_id})
    duration = video.get("duration", 0) if video else 0
    
    # Update user statistics
    await db.users.update_one(
        {"id": user_id},
        {
            "$inc": {
                "statistics.total_videos_watched": 1,
                "statistics.total_time_watched": duration
            }
        }
    )
    
    # Update streak
    await update_user_streak(user_id)
    
    # Check for new medals
    new_medals = await check_and_award_medals(user_id)
    
    return {"success": True, "new_medals": new_medals}

# Quiz Endpoints
@api_router.post("/quiz/generate", response_model=dict)
async def generate_quiz(request: GenerateQuizRequest):
    """Generate a quiz based on watched videos using AI"""
    user = await db.users.find_one({"id": request.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get video details
    videos = await db.videos.find({"id": {"$in": request.video_ids}}).to_list(100)
    if not videos:
        raise HTTPException(status_code=404, detail="No videos found")
    
    grade = user.get("grade", "k")
    subjects = list(set([v.get("subject", "general") for v in videos]))
    video_titles = [v.get("title", "") for v in videos]
    video_descriptions = [v.get("description", "") for v in videos]
    
    # Generate questions using AI
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get("EMERGENT_LLM_KEY", "")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"quiz_{uuid.uuid4()}",
            system_message="""You are an educational quiz generator for children. Generate age-appropriate quiz questions based on video content.
            
            IMPORTANT: Return ONLY a valid JSON array with no additional text. Each question should have:
            - "question": the question text
            - "options": array of 4 answer choices
            - "correct_answer": index (0-3) of correct option
            - "explanation": brief explanation of the correct answer
            - "difficulty": "easy", "medium", or "hard"
            
            Make questions fun and engaging for kids!"""
        ).with_model("openai", "gpt-4.1-mini")
        
        # Determine difficulty based on grade
        if grade in ["pre-k", "k", "1", "2"]:
            difficulty = "easy"
            num_questions = 3
        elif grade in ["3", "4", "5", "6"]:
            difficulty = "medium"
            num_questions = 4
        else:
            difficulty = "mixed"
            num_questions = 5
        
        prompt = f"""Generate {num_questions} quiz questions for a {grade} grade student about these educational videos:

Videos watched:
{chr(10).join([f"- {title}: {desc}" for title, desc in zip(video_titles, video_descriptions)])}

Subjects covered: {', '.join(subjects)}

The questions should be {difficulty} difficulty and appropriate for grade {grade}.
Return ONLY a valid JSON array of questions."""

        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse the response
        import json
        # Clean up response - remove markdown code blocks if present
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        response_text = response_text.strip()
        
        questions_data = json.loads(response_text)
        
        questions = []
        for i, q in enumerate(questions_data):
            questions.append(QuizQuestion(
                id=f"q_{uuid.uuid4()}",
                question=q.get("question", ""),
                options=q.get("options", []),
                correct_answer=q.get("correct_answer", 0),
                explanation=q.get("explanation", ""),
                difficulty=q.get("difficulty", "medium")
            ))
        
    except Exception as e:
        logger.error(f"Error generating quiz with AI: {e}")
        # Fallback to basic questions
        questions = [
            QuizQuestion(
                id=f"q_{uuid.uuid4()}",
                question="What was the main topic of the videos you watched?",
                options=subjects + ["All of the above"] if len(subjects) < 4 else subjects[:4],
                correct_answer=len(subjects) if len(subjects) < 4 else 0,
                explanation="The videos covered various educational topics!",
                difficulty="easy"
            )
        ]
    
    # Create and save quiz
    quiz = Quiz(
        video_ids=request.video_ids,
        questions=[q.dict() for q in questions],
        grade=grade,
        subject=subjects[0] if subjects else "general"
    )
    
    await db.quizzes.insert_one(quiz.dict())
    
    return quiz.dict()

@api_router.post("/quiz/submit", response_model=dict)
async def submit_quiz(submission: QuizSubmission):
    """Submit quiz answers and get results"""
    quiz = await db.quizzes.find_one({"id": submission.quiz_id})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    user = await db.users.find_one({"id": submission.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    questions = quiz.get("questions", [])
    correct_answers = []
    score = 0
    
    for i, answer in enumerate(submission.answers):
        if i < len(questions):
            if answer == questions[i].get("correct_answer"):
                score += 1
                correct_answers.append(i)
    
    total_questions = len(questions)
    
    # Calculate coins earned (10 per correct answer, bonus for perfect)
    earned_coins = score * 10
    if score == total_questions:
        earned_coins += 25  # Perfect score bonus
    
    # Update user statistics
    await db.users.update_one(
        {"id": submission.user_id},
        {
            "$inc": {
                "statistics.total_quizzes_taken": 1,
                "statistics.correct_answers": score,
                "statistics.total_answers": total_questions,
                "coins": earned_coins
            }
        }
    )
    
    # Check for new medals
    new_medals = await check_and_award_medals(submission.user_id)
    
    # Save quiz result
    result = QuizResult(
        user_id=submission.user_id,
        quiz_id=submission.quiz_id,
        score=score,
        total_questions=total_questions,
        correct_answers=correct_answers,
        earned_coins=earned_coins,
        earned_medals=new_medals
    )
    
    await db.quiz_results.insert_one(result.dict())
    
    # Return result with question details
    return {
        **result.dict(),
        "questions": questions,
        "user_answers": submission.answers,
        "percentage": round((score / total_questions) * 100) if total_questions > 0 else 0
    }

# Medal Endpoints
@api_router.get("/medals")
async def get_all_medals():
    """Get all available medals with their requirements"""
    return MEDALS

@api_router.get("/medals/{user_id}")
async def get_user_medals(user_id: str):
    """Get medals earned by a specific user"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    earned_medals = user.get("medals", [])
    
    # Get all medals and mark which ones are earned
    all_medals = []
    for medal in MEDALS:
        medal_info = {**medal}
        earned = next((m for m in earned_medals if m["id"] == medal["id"]), None)
        medal_info["earned"] = earned is not None
        medal_info["earned_at"] = earned.get("earned_at") if earned else None
        all_medals.append(medal_info)
    
    return all_medals

# Store Endpoints
@api_router.get("/store")
async def get_store_items(category: Optional[str] = None):
    """Get all store items, optionally filtered by category"""
    # Seed store items if not present
    count = await db.store_items.count_documents({})
    if count == 0:
        await db.store_items.insert_many(STORE_ITEMS)
    
    query = {}
    if category:
        query["category"] = category
    
    items = await db.store_items.find(query).to_list(100)
    for item in items:
        item.pop("_id", None)
    return items

@api_router.post("/store/purchase")
async def purchase_item(user_id: str, item_id: str):
    """Purchase an item from the store"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    item = await db.store_items.find_one({"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Check if already purchased
    if item_id in user.get("store_purchases", []):
        raise HTTPException(status_code=400, detail="Item already purchased")
    
    # Check if user has enough coins
    if user.get("coins", 0) < item.get("price", 0):
        raise HTTPException(status_code=400, detail="Not enough coins")
    
    # Process purchase
    await db.users.update_one(
        {"id": user_id},
        {
            "$inc": {"coins": -item.get("price", 0)},
            "$push": {"store_purchases": item_id}
        }
    )
    
    # If it's a theme or avatar, auto-apply it
    unlock_content = item.get("unlock_content", {})
    update_data = {}
    if "theme" in unlock_content:
        update_data["theme"] = unlock_content["theme"]
    if "avatar" in unlock_content:
        update_data["avatar"] = unlock_content["avatar"]
    
    if update_data:
        await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    # Get updated user
    updated_user = await db.users.find_one({"id": user_id})
    updated_user.pop("_id", None)
    
    return {"success": True, "user": updated_user, "purchased_item": item}

# Statistics Endpoint
@api_router.get("/statistics/{user_id}")
async def get_user_statistics(user_id: str):
    """Get detailed statistics for a user"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    stats = user.get("statistics", {})
    medals = user.get("medals", [])
    
    # Calculate additional stats
    accuracy = 0
    if stats.get("total_answers", 0) > 0:
        accuracy = round((stats.get("correct_answers", 0) / stats.get("total_answers", 0)) * 100)
    
    return {
        "total_videos_watched": stats.get("total_videos_watched", 0),
        "total_quizzes_taken": stats.get("total_quizzes_taken", 0),
        "correct_answers": stats.get("correct_answers", 0),
        "total_answers": stats.get("total_answers", 0),
        "accuracy_percentage": accuracy,
        "streak_days": stats.get("streak_days", 0),
        "total_time_watched_minutes": round(stats.get("total_time_watched", 0) / 60),
        "medals_earned": len(medals),
        "total_medals": len(MEDALS),
        "coins": user.get("coins", 0),
        "subjects_completed": stats.get("subjects_completed", []),
        "medal_breakdown": {
            "bronze": len([m for m in medals if m.get("tier") == "bronze"]),
            "silver": len([m for m in medals if m.get("tier") == "silver"]),
            "gold": len([m for m in medals if m.get("tier") == "gold"]),
            "platinum": len([m for m in medals if m.get("tier") == "platinum"]),
        }
    }

# Video Settings Endpoint
@api_router.put("/users/{user_id}/video-settings")
async def update_video_settings(user_id: str, settings: Dict[str, int]):
    """Update video watching settings (limits before quiz)"""
    valid_keys = ["short_video_limit", "long_video_limit"]
    update_dict = {f"video_settings.{k}": v for k, v in settings.items() if k in valid_keys}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="Invalid settings")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    user = await db.users.find_one({"id": user_id})
    user.pop("_id", None)
    return user

# Include the router in the main app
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
