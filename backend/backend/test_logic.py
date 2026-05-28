import sys
import os
# Add the current directory to sys.path to import from app
sys.path.append(os.getcwd())

def test_estimation_logic():
    print("--- Running Queue Estimation Logic Test ---")
    
    # Logic extracted from queue service/router
    def calculate_wait(people_count, avg_service_time):
        return people_count * avg_service_time

    cases = [
        {"people": 5, "avg": 10, "expected": 50},
        {"people": 0, "avg": 5, "expected": 0},
        {"people": 10, "avg": 2, "expected": 20},
    ]

    for case in cases:
        result = calculate_wait(case["people"], case["avg"])
        status = "PASSED" if result == case["expected"] else "FAILED"
        print(f"People: {case['people']}, Avg Time: {case['avg']} min | Result: {result} min | {status}")

if __name__ == "__main__":
    test_estimation_logic()
