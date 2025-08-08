# Injects a Skill Gain Scene when the PC is ready to gain
id: skill_gain
description: Compose a short scene inviting the player to pick a new skill or perk.
when:
  any:
    - equals: ["{{pc.flags.ready_to_level}}", true]   # keep the existing flag; rename in UI as “Ready to Gain”

sections:
  - id: system_rules
    source: rules/system_prompt.md
    cap_tokens: 200

  - id: style
    source: rules/dm_style.md
    cap_tokens: 120

  - id: recap
    dynamic: |
      Use the last ~8 lines from session.json plus any campaign facts tagged with {{scene.tags}}.
    cap_tokens: 180

  - id: trigger_context
    dynamic: |
      From progression/milestone_triggers.json, pull the most recent matching trigger for {{pc.name}}.
      Expose: recent_milestone, scene_tags, location, mentor_name, artifact (if any).
    cap_tokens: 120

  - id: offer_choices
    dynamic: |
      Suggest 1–2 candidate skills from mechanics/skills.json filtered by scene_tags and pc.trained_skills (avoid duplicates).
      Suggest 1–2 perks from progression/perk_catalog.json filtered by suggested_perk_tags/requires_*.
      Expose: new_skill_name, skill_type, new_perk_name.

  - id: template
    source: narrative/templates/skill_gain_scenes.md#{{preferred_template}}
    fallback: narrative/templates/skill_gain_scenes.md#reflective_solitude
    variables:
      pc_name: "{{pc.name}}"
      recent_milestone: "{{trigger_context.recent_milestone}}"
      new_skill_name: "{{offer_choices.skills[0].name}}"
      skill_type: "{{offer_choices.skills[0].type}}"
      new_perk_name: "{{offer_choices.perks[0].name}}"
      scene_tags: "{{trigger_context.scene_tags}}"
      mentor_name: "{{trigger_context.mentor_name}}"
      location: "{{trigger_context.location}}"
      artifact: "{{trigger_context.artifact}}"
    cap_tokens: 220

  - id: prompt_player
    literal: |
      **Choose one**:
      1) Learn *{{offer_choices.skills[0].name}}* ({{offer_choices.skills[0].type}})  
      2) Take *{{offer_choices.perks[0].name}}* (perk)

      You may ask a clarifying question first.

post_actions:
  - if_player_choice:
      on: "1"
      then:
        - add_pc_trained_skill: "{{offer_choices.skills[0].id}}"
        - append_pc_milestone:
            id: "sgs_{{timestamp}}"
            name: "Gained {{offer_choices.skills[0].name}}"
            tags: ["sgs","skill_gain","{{offer_choices.skills[0].type|lower}}"]
            trigger_ref: "{{trigger_context.trigger_id}}"
        - set_pc_flag: { key: "ready_to_level", value: false }
  - if_player_choice:
      on: "2"
      then:
        - add_pc_perk:
            perk_id: "{{offer_choices.perks[0].id}}"
            source_milestone_id: "{{trigger_context.trigger_id}}"
        - append_pc_milestone:
            id: "sgs_{{timestamp}}"
            name: "Gained perk: {{offer_choices.perks[0].name}}"
            tags: ["sgs","perk_gain","{{offer_choices.perks[0].tags|first}}"]
            trigger_ref: "{{trigger_context.trigger_id}}"
        - set_pc_flag: { key: "ready_to_level", value: false }
