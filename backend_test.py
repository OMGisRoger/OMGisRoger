#!/usr/bin/env python3
"""
Backend API Testing for EduKids TikTok-style Recommendation System
Tests the new recommendation APIs including categories, feed, engagement tracking, and preferences.
"""

import requests
import json
import time
from typing import Dict, List, Any

# Backend URL from environment
BACKEND_URL = "https://eduplay-48.preview.emergentagent.com/api"

# Test user data (already created according to review request)
TEST_USER_ID = "8c911275-81d9-4bef-a3da-e841e9450803"
TEST_USER_GRADE = "2"
TEST_USER_PREFERRED_CATEGORIES = ["animals", "comedy"]

class RecommendationSystemTester:
    def __init__(self):
        self.backend_url = BACKEND_URL
        self.test_results = []
        self.session = requests.Session()
        
    def log_result(self, test_name: str, success: bool, details: str, response_data: Any = None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
    
    def test_categories_api(self):
        """Test GET /api/categories - Returns list of 10 video categories"""
        try:
            response = self.session.get(f"{self.backend_url}/categories")
            
            if response.status_code != 200:
                self.log_result("Categories API", False, f"HTTP {response.status_code}", response.text)
                return False
            
            categories = response.json()
            
            # Verify structure and content
            if not isinstance(categories, list):
                self.log_result("Categories API", False, "Response is not a list", categories)
                return False
            
            if len(categories) != 10:
                self.log_result("Categories API", False, f"Expected 10 categories, got {len(categories)}", categories)
                return False
            
            # Check expected categories
            expected_cats = ["animals", "music", "comedy", "science", "art", "nature", "sports", "stories", "magic", "diy"]
            actual_cats = [cat.get("id") for cat in categories]
            
            missing_cats = set(expected_cats) - set(actual_cats)
            if missing_cats:
                self.log_result("Categories API", False, f"Missing categories: {missing_cats}", categories)
                return False
            
            # Verify each category has required fields
            for cat in categories:
                required_fields = ["id", "name", "icon", "color"]
                missing_fields = [field for field in required_fields if field not in cat]
                if missing_fields:
                    self.log_result("Categories API", False, f"Category {cat.get('id')} missing fields: {missing_fields}", cat)
                    return False
            
            self.log_result("Categories API", True, f"Successfully returned {len(categories)} categories with correct structure")
            return True
            
        except Exception as e:
            self.log_result("Categories API", False, f"Exception: {str(e)}")
            return False
    
    def test_video_feed_api(self):
        """Test GET /api/videos/feed/{user_id} - Returns personalized recommendations"""
        try:
            response = self.session.get(f"{self.backend_url}/videos/feed/{TEST_USER_ID}")
            
            if response.status_code != 200:
                self.log_result("Video Feed API", False, f"HTTP {response.status_code}", response.text)
                return False
            
            videos = response.json()
            
            if not isinstance(videos, list):
                self.log_result("Video Feed API", False, "Response is not a list", videos)
                return False
            
            if len(videos) == 0:
                self.log_result("Video Feed API", False, "No videos returned", videos)
                return False
            
            # Check video structure
            for video in videos[:3]:  # Check first 3 videos
                required_fields = ["id", "title", "category", "grade_levels", "recommendation_score"]
                missing_fields = [field for field in required_fields if field not in video]
                if missing_fields:
                    self.log_result("Video Feed API", False, f"Video {video.get('id')} missing fields: {missing_fields}", video)
                    return False
                
                # Verify grade filtering - videos should include grade "2"
                if TEST_USER_GRADE not in video.get("grade_levels", []):
                    self.log_result("Video Feed API", False, f"Video {video.get('id')} not appropriate for grade {TEST_USER_GRADE}", video)
                    return False
                
                # Verify recommendation_score exists and is numeric
                rec_score = video.get("recommendation_score")
                if not isinstance(rec_score, (int, float)):
                    self.log_result("Video Feed API", False, f"Invalid recommendation_score for video {video.get('id')}: {rec_score}", video)
                    return False
            
            # Check if preferred categories get higher scores (animals, comedy should be boosted)
            preferred_videos = [v for v in videos if v.get("category") in TEST_USER_PREFERRED_CATEGORIES]
            other_videos = [v for v in videos if v.get("category") not in TEST_USER_PREFERRED_CATEGORIES]
            
            if preferred_videos and other_videos:
                avg_preferred_score = sum(v["recommendation_score"] for v in preferred_videos) / len(preferred_videos)
                avg_other_score = sum(v["recommendation_score"] for v in other_videos) / len(other_videos)
                
                if avg_preferred_score <= avg_other_score:
                    self.log_result("Video Feed API", False, f"Preferred categories not boosted. Preferred avg: {avg_preferred_score}, Other avg: {avg_other_score}")
                    return False
            
            self.log_result("Video Feed API", True, f"Successfully returned {len(videos)} personalized videos with proper grade filtering and preference boosting")
            return True
            
        except Exception as e:
            self.log_result("Video Feed API", False, f"Exception: {str(e)}")
            return False
    
    def test_engagement_tracking_api(self):
        """Test POST /api/videos/engagement - Track user engagement"""
        try:
            # Test engagement data
            engagement_data = {
                "video_id": "v1",
                "category": "animals", 
                "watch_time": 15,
                "completed": True,
                "liked": True,
                "replayed": False
            }
            
            response = self.session.post(
                f"{self.backend_url}/videos/engagement?user_id={TEST_USER_ID}",
                json=engagement_data
            )
            
            if response.status_code != 200:
                self.log_result("Engagement Tracking API", False, f"HTTP {response.status_code}", response.text)
                return False
            
            result = response.json()
            
            if not result.get("success"):
                self.log_result("Engagement Tracking API", False, "API returned success=false", result)
                return False
            
            # Verify engagement data is returned
            engagement = result.get("engagement", {})
            if not engagement:
                self.log_result("Engagement Tracking API", False, "No engagement data returned", result)
                return False
            
            # Check required engagement fields
            required_fields = ["total_watch_time", "likes", "replays", "completions", "views", "watched_ids"]
            missing_fields = [field for field in required_fields if field not in engagement]
            if missing_fields:
                self.log_result("Engagement Tracking API", False, f"Missing engagement fields: {missing_fields}", engagement)
                return False
            
            # Verify the engagement was properly tracked
            if engagement["total_watch_time"] < 15:
                self.log_result("Engagement Tracking API", False, f"Watch time not properly tracked: {engagement['total_watch_time']}", engagement)
                return False
            
            if engagement["likes"] < 1:
                self.log_result("Engagement Tracking API", False, f"Like not properly tracked: {engagement['likes']}", engagement)
                return False
            
            if engagement["completions"] < 1:
                self.log_result("Engagement Tracking API", False, f"Completion not properly tracked: {engagement['completions']}", engagement)
                return False
            
            if "v1" not in engagement.get("watched_ids", []):
                self.log_result("Engagement Tracking API", False, f"Video ID not added to watched_ids: {engagement['watched_ids']}", engagement)
                return False
            
            self.log_result("Engagement Tracking API", True, "Successfully tracked engagement with proper data updates")
            return True
            
        except Exception as e:
            self.log_result("Engagement Tracking API", False, f"Exception: {str(e)}")
            return False
    
    def test_engagement_affects_recommendations(self):
        """Test that engagement tracking affects future recommendations"""
        try:
            # Get initial recommendations
            initial_response = self.session.get(f"{self.backend_url}/videos/feed/{TEST_USER_ID}")
            if initial_response.status_code != 200:
                self.log_result("Engagement Impact Test", False, "Failed to get initial recommendations", initial_response.text)
                return False
            
            initial_videos = initial_response.json()
            initial_animals_scores = [v["recommendation_score"] for v in initial_videos if v.get("category") == "animals"]
            
            # Track more engagement with animals category
            for i in range(3):
                engagement_data = {
                    "video_id": f"v{i+10}",
                    "category": "animals",
                    "watch_time": 30,
                    "completed": True,
                    "liked": True,
                    "replayed": True
                }
                
                response = self.session.post(
                    f"{self.backend_url}/videos/engagement?user_id={TEST_USER_ID}",
                    json=engagement_data
                )
                
                if response.status_code != 200:
                    self.log_result("Engagement Impact Test", False, f"Failed to track engagement {i+1}", response.text)
                    return False
            
            # Get new recommendations
            new_response = self.session.get(f"{self.backend_url}/videos/feed/{TEST_USER_ID}")
            if new_response.status_code != 200:
                self.log_result("Engagement Impact Test", False, "Failed to get new recommendations", new_response.text)
                return False
            
            new_videos = new_response.json()
            new_animals_scores = [v["recommendation_score"] for v in new_videos if v.get("category") == "animals"]
            
            # Check if animals category scores improved
            if initial_animals_scores and new_animals_scores:
                avg_initial = sum(initial_animals_scores) / len(initial_animals_scores)
                avg_new = sum(new_animals_scores) / len(new_animals_scores)
                
                if avg_new <= avg_initial:
                    self.log_result("Engagement Impact Test", False, f"Animals scores didn't improve after engagement. Initial: {avg_initial}, New: {avg_new}")
                    return False
            
            self.log_result("Engagement Impact Test", True, "Engagement successfully affects future recommendations")
            return True
            
        except Exception as e:
            self.log_result("Engagement Impact Test", False, f"Exception: {str(e)}")
            return False
    
    def test_user_preferences_api(self):
        """Test PUT /api/users/{user_id}/preferences - Update preferred categories"""
        try:
            # Test updating preferences
            new_preferences = ["science", "nature", "art"]
            
            response = self.session.put(
                f"{self.backend_url}/users/{TEST_USER_ID}/preferences",
                json=new_preferences
            )
            
            if response.status_code != 200:
                self.log_result("User Preferences API", False, f"HTTP {response.status_code}", response.text)
                return False
            
            result = response.json()
            
            if not result.get("success"):
                self.log_result("User Preferences API", False, "API returned success=false", result)
                return False
            
            returned_prefs = result.get("preferred_categories", [])
            if set(returned_prefs) != set(new_preferences):
                self.log_result("User Preferences API", False, f"Preferences not updated correctly. Expected: {new_preferences}, Got: {returned_prefs}", result)
                return False
            
            # Verify preferences affect recommendations
            feed_response = self.session.get(f"{self.backend_url}/videos/feed/{TEST_USER_ID}")
            if feed_response.status_code != 200:
                self.log_result("User Preferences API", False, "Failed to get feed after preference update", feed_response.text)
                return False
            
            videos = feed_response.json()
            science_videos = [v for v in videos if v.get("category") == "science"]
            other_videos = [v for v in videos if v.get("category") not in new_preferences]
            
            if science_videos and other_videos:
                avg_science_score = sum(v["recommendation_score"] for v in science_videos) / len(science_videos)
                avg_other_score = sum(v["recommendation_score"] for v in other_videos) / len(other_videos)
                
                if avg_science_score <= avg_other_score:
                    self.log_result("User Preferences API", False, f"Updated preferences not reflected in recommendations. Science avg: {avg_science_score}, Other avg: {avg_other_score}")
                    return False
            
            # Restore original preferences
            restore_response = self.session.put(
                f"{self.backend_url}/users/{TEST_USER_ID}/preferences",
                json=TEST_USER_PREFERRED_CATEGORIES
            )
            
            self.log_result("User Preferences API", True, "Successfully updated preferences and verified impact on recommendations")
            return True
            
        except Exception as e:
            self.log_result("User Preferences API", False, f"Exception: {str(e)}")
            return False
    
    def test_user_exists(self):
        """Verify the test user exists"""
        try:
            response = self.session.get(f"{self.backend_url}/users/{TEST_USER_ID}")
            
            if response.status_code != 200:
                self.log_result("Test User Verification", False, f"Test user not found. HTTP {response.status_code}", response.text)
                return False
            
            user = response.json()
            
            if user.get("grade") != TEST_USER_GRADE:
                self.log_result("Test User Verification", False, f"User grade mismatch. Expected: {TEST_USER_GRADE}, Got: {user.get('grade')}", user)
                return False
            
            self.log_result("Test User Verification", True, f"Test user exists with correct grade: {TEST_USER_GRADE}")
            return True
            
        except Exception as e:
            self.log_result("Test User Verification", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all recommendation system tests"""
        print("=" * 80)
        print("TESTING EDUKIDS TIKTOK-STYLE RECOMMENDATION SYSTEM APIs")
        print("=" * 80)
        print(f"Backend URL: {self.backend_url}")
        print(f"Test User ID: {TEST_USER_ID}")
        print(f"Test User Grade: {TEST_USER_GRADE}")
        print(f"Test User Preferred Categories: {TEST_USER_PREFERRED_CATEGORIES}")
        print("=" * 80)
        
        # Run tests in order
        tests = [
            ("Test User Verification", self.test_user_exists),
            ("Categories API", self.test_categories_api),
            ("Video Feed API", self.test_video_feed_api),
            ("Engagement Tracking API", self.test_engagement_tracking_api),
            ("Engagement Impact Test", self.test_engagement_affects_recommendations),
            ("User Preferences API", self.test_user_preferences_api),
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            print(f"\n--- Running {test_name} ---")
            if test_func():
                passed += 1
            time.sleep(1)  # Brief pause between tests
        
        print("\n" + "=" * 80)
        print("TEST SUMMARY")
        print("=" * 80)
        print(f"Passed: {passed}/{total}")
        print(f"Failed: {total - passed}/{total}")
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! Recommendation system is working correctly.")
        else:
            print("⚠️  Some tests failed. Check the details above.")
        
        print("\nDetailed Results:")
        for result in self.test_results:
            status = "✅" if result["success"] else "❌"
            print(f"{status} {result['test']}: {result['details']}")
        
        return passed == total

if __name__ == "__main__":
    tester = RecommendationSystemTester()
    success = tester.run_all_tests()
    exit(0 if success else 1)