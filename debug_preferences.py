#!/usr/bin/env python3
"""
Focused test for User Preferences API issue
"""

import requests
import json

BACKEND_URL = "https://eduplay-48.preview.emergentagent.com/api"
TEST_USER_ID = "8c911275-81d9-4bef-a3da-e841e9450803"

def test_preferences_debug():
    session = requests.Session()
    
    print("=== DEBUGGING USER PREFERENCES API ===")
    
    # 1. Check current user state
    user_response = session.get(f"{BACKEND_URL}/users/{TEST_USER_ID}")
    user = user_response.json()
    print(f"Current preferred categories: {user.get('preferred_categories', [])}")
    print(f"Current engagement data: {json.dumps(user.get('engagement', {}), indent=2)}")
    
    # 2. Get current feed
    feed_response = session.get(f"{BACKEND_URL}/videos/feed/{TEST_USER_ID}")
    videos = feed_response.json()
    
    print(f"\nCurrent feed has {len(videos)} videos")
    
    # Group by category and show scores
    category_scores = {}
    for video in videos:
        cat = video.get('category')
        score = video.get('recommendation_score', 0)
        if cat not in category_scores:
            category_scores[cat] = []
        category_scores[cat].append(score)
    
    print("\nCategory average scores:")
    for cat, scores in category_scores.items():
        avg_score = sum(scores) / len(scores)
        print(f"  {cat}: {avg_score:.2f} (from {len(scores)} videos)")
    
    # 3. Test updating to completely different preferences
    print(f"\n=== Testing preference update ===")
    new_prefs = ["diy", "magic"]  # Categories with likely no engagement
    
    pref_response = session.put(f"{BACKEND_URL}/users/{TEST_USER_ID}/preferences", json=new_prefs)
    print(f"Preference update response: {pref_response.json()}")
    
    # 4. Get new feed immediately
    new_feed_response = session.get(f"{BACKEND_URL}/videos/feed/{TEST_USER_ID}")
    new_videos = new_feed_response.json()
    
    print(f"\nNew feed has {len(new_videos)} videos")
    
    # Group by category and show new scores
    new_category_scores = {}
    for video in new_videos:
        cat = video.get('category')
        score = video.get('recommendation_score', 0)
        if cat not in new_category_scores:
            new_category_scores[cat] = []
        new_category_scores[cat].append(score)
    
    print("\nNew category average scores:")
    for cat, scores in new_category_scores.items():
        avg_score = sum(scores) / len(scores)
        is_preferred = "⭐ PREFERRED" if cat in new_prefs else ""
        print(f"  {cat}: {avg_score:.2f} (from {len(scores)} videos) {is_preferred}")
    
    # 5. Check if preferred categories have higher scores
    preferred_scores = []
    other_scores = []
    
    for video in new_videos:
        cat = video.get('category')
        score = video.get('recommendation_score', 0)
        if cat in new_prefs:
            preferred_scores.append(score)
        else:
            other_scores.append(score)
    
    if preferred_scores and other_scores:
        avg_preferred = sum(preferred_scores) / len(preferred_scores)
        avg_other = sum(other_scores) / len(other_scores)
        print(f"\nPreferred categories avg score: {avg_preferred:.2f}")
        print(f"Other categories avg score: {avg_other:.2f}")
        print(f"Boost working: {'✅ YES' if avg_preferred > avg_other else '❌ NO'}")
    else:
        print(f"\nCannot compare - Preferred videos: {len(preferred_scores)}, Other videos: {len(other_scores)}")

if __name__ == "__main__":
    test_preferences_debug()