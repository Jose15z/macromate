"""The camp: creatures, exploration, cooking and progress.

Kept apart from the nutrition code on purpose. Nutrition never imports game
rules; it only calls `game.hooks` after its own work is committed, and the
game never reads calories, macros, goals or body weight.
"""
