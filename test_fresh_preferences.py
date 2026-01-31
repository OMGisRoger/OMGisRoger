#!/usr/bin/env python3
"""
Test preferences with a fresh user (no engagement history)
"""

import requests
import json
import uuid

BACKEND_URL = "https://eduplay-48.preview.emergentagent.com/api"

def test_fresh_user_preferences():
    session = requests.Session()
    
    print("=== TESTING PREFERENCES WITH FRESH USER ===")
    
    # Create a new user with specific preferences
    new_user_id = str(uuid.uuid4())
    user_data = {
        "name": "Test User Fresh",
        "age": 8,
        "grade": "2",
        "avatar": "bear",
        "theme": "ocean",
        "preferred_categories": ["science", "art"]
    }
    
    create_response = session.post(f"{BACKEND_URL}/users", json=user_data)
    if create_response.status_code != 200:
        print(f"❌ Failed to create user: {create_response.text}")
        return False
    
    created_user = create_response.json()
    user_id = created_user["id"]
    print(f"✅ Created fresh user: {user_id}")
    print(f"   Preferred categories: {created_user['preferred_categories']}")
    
    # Get recommendations for fresh user
    feed_response = session.get(f"{BACKEND_URL}/videos/feed/{user_id}")
    if feed_response.status_code != 200:
        print(f"❌ Failed to get feed: {feed_response.text}")
        return False
    
    videos = feed_response.json()
    print(f"✅ Got {len(videos)} videos in feed")
    
    # Analyze scores by category
    category_scores = {}
    for video in videos:
        cat = video.get('category')
        score = video.get('recommendation_score', 0)
        if cat not in category_scores:
            category_scores[cat] = []
        category_scores[cat].append(score)
    
    print("\nCategory scores for fresh user:")
    preferred_cats = ["science", "art"]
    preferred_scores = []
    other_scores = []
    
    for cat, scores in category_scores.items():
        avg_score = sum(scores) / len(scores)
        is_preferred = cat in preferred_cats
        marker = "⭐ PREFERRED" if is_preferred else ""
        print(f"  {cat}: {avg_score:.2f} (from {len(scores)} videos) {marker}")
        
        if is_preferred:
            preferred_scores.extend(scores)
        else:
            other_scores.extend(scores)
    
    # Check if preferences are working
    if preferred_scores and other_scores:
        avg_preferred = sum(preferred_scores) / len(preferred_scores)
        avg_other = sum(other_scores) / len(other_scores)
        
        print(f"\nFresh user results:")
        print(f"Preferred categories avg: {avg_preferred:.2f}")
        print(f"Other categories avg: {avg_other:.2f}")
        print(f"Preference boost working: {'✅ YES' if avg_preferred > avg_other else '❌ NO'}")
        
        return avg_preferred > avg_other
    else:
        print("❌ Cannot test - insufficient video variety")
        return False

if __name__ == "__main__":
    success = test_fresh_user_preferences()
    exit(0 if success else 1)