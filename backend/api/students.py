"""Student records now live in MongoDB; retained as the existing CLI entry point."""
from .database import list_students

if __name__ == '__main__':
    from backend.seed_demo import seed
    seed()
