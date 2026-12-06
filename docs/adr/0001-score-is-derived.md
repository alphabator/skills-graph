# Skill Score is derived, never stored

A Skill's Score is always computed as its Initial Score plus the Weights (Low 6, Medium 12, High 18) of every linked Activity whose status is Completed. It is never stored as a running total. Because of this, editing a Weight, un-completing an Activity, unlinking it or deleting it corrects the Score automatically, and history can't drift. The only Score input the user edits directly is the Initial Score.

## Considered Options

- **Stored running total**: add the points when an Activity is completed. Rejected because every later edit would need compensating writes, and the total would drift from the Activity history.
