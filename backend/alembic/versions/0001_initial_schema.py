"""initial schema: users, score_history, game_sessions (with consent timestamps)

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-05-15 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("username", sa.String(length=50), nullable=False),
        sa.Column("mobile_number", sa.String(length=20), nullable=True),
        sa.Column("password_hash", sa.String(length=255), nullable=True),
        sa.Column("xp", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("level", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("total_games", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("average_accuracy", sa.Float(), nullable=False, server_default=sa.text("0")),
        sa.Column("daily_best_score", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("all_time_best_score", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("profile_picture_unlocked", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("profile_avatar", sa.String(length=8), nullable=True),
        sa.Column("number_one_weeks", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("badges", sa.JSON(), nullable=True),
        sa.Column("champion_badges", sa.JSON(), nullable=True),
        sa.Column("next_badge_goal", sa.String(length=255), nullable=True),
        sa.Column("accepted_terms", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("accepted_privacy", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("terms_accepted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("terms_version", sa.String(length=20), nullable=True),
        sa.Column("privacy_accepted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("privacy_version", sa.String(length=20), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("username", name="uq_users_username"),
        sa.UniqueConstraint("mobile_number", name="uq_users_mobile_number"),
    )
    op.create_index("ix_users_username", "users", ["username"])
    op.create_index("ix_users_mobile_number", "users", ["mobile_number"])

    op.create_table(
        "score_history",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("operation", sa.String(length=20), nullable=False),
        sa.Column("difficulty", sa.String(length=20), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("accuracy", sa.Float(), nullable=False, server_default=sa.text("0")),
        sa.Column("rank", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_score_history_user_id", "score_history", ["user_id"])

    op.create_table(
        "game_sessions",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("session_id", sa.String(length=64), nullable=False),
        sa.Column("room_code", sa.String(length=16), nullable=False),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("operation", sa.String(length=20), nullable=False),
        sa.Column("difficulty", sa.String(length=20), nullable=False),
        sa.Column("result_payload", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("session_id", name="uq_game_sessions_session_id"),
    )
    op.create_index("ix_game_sessions_session_id", "game_sessions", ["session_id"])
    op.create_index("ix_game_sessions_room_code", "game_sessions", ["room_code"])
    op.create_index("ix_game_sessions_user_id", "game_sessions", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_game_sessions_user_id", table_name="game_sessions")
    op.drop_index("ix_game_sessions_room_code", table_name="game_sessions")
    op.drop_index("ix_game_sessions_session_id", table_name="game_sessions")
    op.drop_table("game_sessions")

    op.drop_index("ix_score_history_user_id", table_name="score_history")
    op.drop_table("score_history")

    op.drop_index("ix_users_mobile_number", table_name="users")
    op.drop_index("ix_users_username", table_name="users")
    op.drop_table("users")
