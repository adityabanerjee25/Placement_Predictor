# Demo account logins

Seed command: `python -m backend.seed_demo` from the repository root.
Each student has six fictional profiles evaluated by the saved prediction model.
These public development credentials are for demonstration only.

| Name | Email | Password |
|---|---|---|
| Aanya Sharma | student01@placementpulse.com | PulseDemo01! |
| Arjun Patel | student02@placementpulse.com | PulseDemo02! |
| Diya Nair | student03@placementpulse.com | PulseDemo03! |
| Rohan Gupta | student04@placementpulse.com | PulseDemo04! |
| Ishita Rao | student05@placementpulse.com | PulseDemo05! |
| Kabir Singh | student06@placementpulse.com | PulseDemo06! |
| Meera Iyer | student07@placementpulse.com | PulseDemo07! |
| Aditya Joshi | student08@placementpulse.com | PulseDemo08! |
| Placement Admin | admin@placementpulse.com | AdminPulseDemo! |

Student login: `/api/auth/login`. Admin login: `/api/auth/admin/login`.
Passwords are stored as salted scrypt hashes in MongoDB. Rerunning the seed
preserves existing passwords and results. Signed-in students can inspect their
saved inputs and scores on the dashboard; admins can inspect student histories
under Student performance. Training CSVs remain on disk.
