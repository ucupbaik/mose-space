// View: CamPlot Studio v2 — Broadcast Camera Plotter & 118 Studio Scenarios Gallery
// Source: z:\mose-space\CAMPLOT\CAMPLOT NEW (118 sub-folders, each with code.html)
// Served at: /camplot-studio/<folder>/code.html via express.static

window.CamplotView = {
  activeSubView: 'dashboard',
  selectedScenario: null,
  searchQuery: '',
  activeCategory: 'all',

  // ─── 118 CAMPLOT NEW Scenarios ─────────────────────────────────────────────
  scenarios: [
    { id: 'broadcast_telemetry_virtual_production', label: 'Broadcast Telemetry & Virtual Production', category: 'broadcast', tags: ['telemetry', 'virtual', 'broadcast'] },
    { id: 'camplot_studio_v2_3d_spatial_frustum_interactive_stage_viewfinder', label: '3D Spatial Frustum – Interactive Stage Viewfinder', category: '3d', tags: ['3d', 'frustum', 'viewfinder', 'spatial'] },
    { id: 'camplot_studio_v2_3d_spatial_viewfinder', label: '3D Spatial Viewfinder', category: '3d', tags: ['3d', 'viewfinder', 'spatial'] },
    { id: 'camplot_studio_v2_3d_spatial_viewfinder_cam_03_jib_vs_stage_inspection', label: '3D Spatial Viewfinder – Cam 03 Jib vs Stage Inspection', category: '3d', tags: ['3d', 'jib', 'inspection'] },
    { id: 'camplot_studio_v2_aws_s3_glacier_cloud_vault_upload_active_82.4_transferred', label: 'AWS S3 Glacier – Cloud Vault Upload (82.4% Transferred)', category: 'archive', tags: ['aws', 's3', 'glacier', 'vault', 'upload'] },
    { id: 'camplot_studio_v2_aws_s3_glacier_vault_ingest_complete_100_synced_arn_receipt', label: 'AWS S3 Glacier – Vault Ingest Complete 100% Synced', category: 'archive', tags: ['aws', 's3', 'glacier', 'complete'] },
    { id: 'camplot_studio_v2_bio_chain_of_custody_signed_specimen_handover_notarized_cue', label: 'Bio Chain of Custody – Signed Specimen Handover', category: 'bio', tags: ['bio', 'custody', 'specimen', 'handover'] },
    { id: 'camplot_studio_v2_broadcast_control_camera_plotter', label: 'Broadcast Control – Camera Plotter MCR', category: 'broadcast', tags: ['broadcast', 'mcr', 'plotter', 'control'] },
    { id: 'camplot_studio_v2_broadcast_emergency_fallback_automation_fail_safe_protocol', label: 'Broadcast Emergency Fallback – Automation Fail-Safe Protocol', category: 'broadcast', tags: ['broadcast', 'emergency', 'fallback', 'fail-safe'] },
    { id: 'camplot_studio_v2_cam_01_dolly_tight_live_prof._elena_vance_close_up', label: 'Cam 01 Dolly Tight LIVE – Elena Vance Close-Up (v1)', category: 'live', tags: ['cam01', 'dolly', 'live', 'close-up'] },
    { id: 'camplot_studio_v2_cam_01_dolly_tight_live_prof._elena_vance_close_up_1', label: 'Cam 01 Dolly Tight LIVE – Elena Vance Close-Up (v2)', category: 'live', tags: ['cam01', 'dolly', 'live'] },
    { id: 'camplot_studio_v2_cam_01_tight_live_lower_third_cleared_cue_07.1_clean_feed', label: 'Cam 01 Tight LIVE – Lower Third Cleared Cue 07.1 Clean Feed', category: 'live', tags: ['cam01', 'lower-third', 'clean-feed'] },
    { id: 'camplot_studio_v2_cam_02_host_close_up_live_cue_06.4_slide_05_breakdown', label: 'Cam 02 Host Close-Up LIVE – Cue 06.4 Slide 05 Breakdown', category: 'live', tags: ['cam02', 'host', 'live', 'slide'] },
    { id: 'camplot_studio_v2_cam_02_rack_focus_simulation_guest_to_host_podium', label: 'Cam 02 Rack Focus Simulation – Guest to Host Podium', category: 'simulation', tags: ['cam02', 'rack-focus', 'simulation', 'podium'] },
    { id: 'camplot_studio_v2_cam_04_overhead_wide_live_cue_06_active', label: 'Cam 04 Overhead Wide LIVE – Cue 06 Active', category: 'live', tags: ['cam04', 'overhead', 'wide', 'live'] },
    { id: 'camplot_studio_v2_cam_04_ptz_audience_reaction_live_cue_07.2_active', label: 'Cam 04 PTZ Audience Reaction LIVE – Cue 07.2', category: 'live', tags: ['cam04', 'ptz', 'audience', 'live'] },
    { id: 'camplot_studio_v2_client_delivery_gateway_cold_storage_media_vault', label: 'Client Delivery Gateway – Cold Storage Media Vault', category: 'archive', tags: ['client', 'delivery', 'cold-storage', 'vault'] },
    { id: 'camplot_studio_v2_cold_boot_initialization_master_pre_flight_diagnostic', label: 'Cold Boot Initialization – Master Pre-Flight Diagnostic', category: 'system', tags: ['cold-boot', 'initialization', 'diagnostic'] },
    { id: 'camplot_studio_v2_cold_storage_vault_sealed_physical_lto_9_chain_of_custody', label: 'Cold Storage Vault Sealed – Physical LTO-9 Chain of Custody', category: 'archive', tags: ['cold-storage', 'vault', 'lto-9'] },
    { id: 'camplot_studio_v2_containment_hood_lowered_100_hermetic_seal_locked_cue_09.0_1', label: 'Containment Hood 100% Lowered – Hermetic Seal Cue 09.0 (v1)', category: 'bio', tags: ['containment', 'hermetic', 'seal'] },
    { id: 'camplot_studio_v2_containment_hood_lowered_100_hermetic_seal_locked_cue_09.0_2', label: 'Containment Hood 100% Lowered – Hermetic Seal Cue 09.0 (v2)', category: 'bio', tags: ['containment', 'hermetic', 'seal'] },
    { id: 'camplot_studio_v2_cryo_vault_door_hermetically_sealed_100_cue_14.0_1', label: 'Cryo Vault Door Hermetically Sealed 100% – Cue 14.0 (v1)', category: 'bio', tags: ['cryo', 'vault', 'hermetic', 'sealed'] },
    { id: 'camplot_studio_v2_cryo_vault_door_hermetically_sealed_100_cue_14.0_2', label: 'Cryo Vault Door Hermetically Sealed 100% – Cue 14.0 (v2)', category: 'bio', tags: ['cryo', 'vault', 'hermetic'] },
    { id: 'camplot_studio_v2_cryo_vault_hatch_open_100_ln2_vapor_venting_cue_13.0_1', label: 'Cryo Vault Hatch Open 100% – LN2 Vapor Venting (v1)', category: 'bio', tags: ['cryo', 'hatch', 'ln2', 'vapor'] },
    { id: 'camplot_studio_v2_cryo_vault_hatch_open_100_ln2_vapor_venting_cue_13.0_2', label: 'Cryo Vault Hatch Open 100% – LN2 Vapor Venting (v2)', category: 'bio', tags: ['cryo', 'hatch', 'ln2'] },
    { id: 'camplot_studio_v2_decon_mist_spray_uv_sterilization_triggered_cue_08.0_1', label: 'Decon Mist Spray UV Sterilization – Cue 08.0 (v1)', category: 'bio', tags: ['decon', 'uv', 'sterilization'] },
    { id: 'camplot_studio_v2_decon_mist_spray_uv_sterilization_triggered_cue_08.0_2', label: 'Decon Mist Spray UV Sterilization – Cue 08.0 (v2)', category: 'bio', tags: ['decon', 'uv', 'sterilization'] },
    { id: 'camplot_studio_v2_dmx_alarm_strobe_cryo_vent_purge_triggered_cue_06.0_1', label: 'DMX Alarm Strobe – Cryo Vent Purge Triggered Cue 06.0 (v1)', category: 'dmx', tags: ['dmx', 'alarm', 'strobe', 'cryo'] },
    { id: 'camplot_studio_v2_dmx_alarm_strobe_cryo_vent_purge_triggered_cue_06.0_2', label: 'DMX Alarm Strobe – Cryo Vent Purge Triggered Cue 06.0 (v2)', category: 'dmx', tags: ['dmx', 'alarm', 'strobe'] },
    { id: 'camplot_studio_v2_dmx_strobe_burst_steam_fx_active_cue_03.0_airlock_breach', label: 'DMX Strobe Burst + Steam FX – Airlock Breach Cue 03.0', category: 'dmx', tags: ['dmx', 'strobe', 'steam', 'fx', 'airlock'] },
    { id: 'camplot_studio_v2_dmx_strobe_burst_steam_fx_triggered_airlock_explosion', label: 'DMX Strobe Burst + Steam FX – Triggered Airlock Explosion', category: 'dmx', tags: ['dmx', 'strobe', 'steam', 'explosion'] },
    { id: 'camplot_studio_v2_dolly_track_simulation_cue_03_active', label: 'Dolly Track Simulation – Cue 03 Active', category: 'simulation', tags: ['dolly', 'track', 'simulation'] },
    { id: 'camplot_studio_v2_final_broadcast_fade_to_black_off_air_archive_cue_20.0', label: 'Final Broadcast Fade to Black – Off-Air Archive Cue 20.0', category: 'broadcast', tags: ['fade', 'black', 'off-air', 'archive'] },
    { id: 'camplot_studio_v2_hardware_phase_lock_committed_smpte_st_2059_2_calibration', label: 'Hardware Phase Lock Committed – SMPTE ST 2059-2 Calibration', category: 'calibration', tags: ['phase-lock', 'smpte', 'calibration'] },
    { id: 'camplot_studio_v2_jib_sweep_complete_quad_lower_third_animated_out_cue_07.05', label: 'Jib Sweep Complete – Quad Lower Third Animated Out Cue 07.05', category: 'live', tags: ['jib', 'sweep', 'lower-third'] },
    { id: 'camplot_studio_v2_jib_sweep_settled_quad_lower_third_animated_out_cue_07.06', label: 'Jib Sweep Settled – Quad Lower Third Animated Out Cue 07.06', category: 'live', tags: ['jib', 'sweep', 'lower-third'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_5_rig_genlocked_master_control', label: 'Live MCR Switcher – 5-Rig Genlocked Master Control', category: 'mcr', tags: ['mcr', 'switcher', 'genlock', 'rig', 'master'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_04.0_technocrane_1', label: 'MCR → Cam 01 Cue 04.0 – Technocrane (v1)', category: 'mcr', tags: ['mcr', 'cam01', 'technocrane'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_04.0_technocrane_2', label: 'MCR → Cam 01 Cue 04.0 – Technocrane (v2)', category: 'mcr', tags: ['mcr', 'cam01', 'technocrane'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_06.0_cryo_chamber_1', label: 'MCR → Cam 01 Cue 06.0 – Cryo Chamber (v1)', category: 'mcr', tags: ['mcr', 'cam01', 'cryo'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_06.0_cryo_chamber_2', label: 'MCR → Cam 01 Cue 06.0 – Cryo Chamber (v2)', category: 'mcr', tags: ['mcr', 'cam01', 'cryo'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_08.0_recovery_1', label: 'MCR → Cam 01 Cue 08.0 – Recovery (v1)', category: 'mcr', tags: ['mcr', 'cam01', 'recovery'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_08.0_recovery_2', label: 'MCR → Cam 01 Cue 08.0 – Recovery (v2)', category: 'mcr', tags: ['mcr', 'cam01', 'recovery'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_10.0_airlock_1', label: 'MCR → Cam 01 Cue 10.0 – Airlock (v1)', category: 'mcr', tags: ['mcr', 'cam01', 'airlock'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_10.0_airlock_2', label: 'MCR → Cam 01 Cue 10.0 – Airlock (v2)', category: 'mcr', tags: ['mcr', 'cam01', 'airlock'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_13.0_centrifuge_1', label: 'MCR → Cam 01 Cue 13.0 – Centrifuge (v1)', category: 'mcr', tags: ['mcr', 'cam01', 'centrifuge'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_13.0_centrifuge_2', label: 'MCR → Cam 01 Cue 13.0 – Centrifuge (v2)', category: 'mcr', tags: ['mcr', 'cam01', 'centrifuge'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_16.0_facility_1', label: 'MCR → Cam 01 Cue 16.0 – Facility (v1)', category: 'mcr', tags: ['mcr', 'cam01', 'facility'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_16.0_facility_2', label: 'MCR → Cam 01 Cue 16.0 – Facility (v2)', category: 'mcr', tags: ['mcr', 'cam01', 'facility'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_01_cue_19.0_master', label: 'MCR → Cam 01 Cue 19.0 – Master', category: 'mcr', tags: ['mcr', 'cam01', 'master'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_01.0_hero_arrival', label: 'MCR → Cam 02 Cue 01.0 – Hero Arrival', category: 'mcr', tags: ['mcr', 'cam02', 'hero', 'arrival'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_05.0_medical_1', label: 'MCR → Cam 02 Cue 05.0 – Medical (v1)', category: 'mcr', tags: ['mcr', 'cam02', 'medical'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_05.0_medical_2', label: 'MCR → Cam 02 Cue 05.0 – Medical (v2)', category: 'mcr', tags: ['mcr', 'cam02', 'medical'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_07.0_emergency_1', label: 'MCR → Cam 02 Cue 07.0 – Emergency (v1)', category: 'mcr', tags: ['mcr', 'cam02', 'emergency'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_07.0_emergency_2', label: 'MCR → Cam 02 Cue 07.0 – Emergency (v2)', category: 'mcr', tags: ['mcr', 'cam02', 'emergency'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_07.3_host_wrap_up', label: 'MCR → Cam 02 Cue 07.3 – Host Wrap Up', category: 'mcr', tags: ['mcr', 'cam02', 'host', 'wrap-up'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_11.0_decon_station_1', label: 'MCR → Cam 02 Cue 11.0 – Decon Station (v1)', category: 'mcr', tags: ['mcr', 'cam02', 'decon'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_11.0_decon_station_2', label: 'MCR → Cam 02 Cue 11.0 – Decon Station (v2)', category: 'mcr', tags: ['mcr', 'cam02', 'decon'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_14.0_cryogenic_1', label: 'MCR → Cam 02 Cue 14.0 – Cryogenic (v1)', category: 'mcr', tags: ['mcr', 'cam02', 'cryo'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_14.0_cryogenic_2', label: 'MCR → Cam 02 Cue 14.0 – Cryogenic (v2)', category: 'mcr', tags: ['mcr', 'cam02', 'cryo'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_17.0_post_action_1', label: 'MCR → Cam 02 Cue 17.0 – Post-Action (v1)', category: 'mcr', tags: ['mcr', 'cam02', 'post-action'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_02_cue_17.0_post_action_2', label: 'MCR → Cam 02 Cue 17.0 – Post-Action (v2)', category: 'mcr', tags: ['mcr', 'cam02', 'post-action'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_02.0_rover_docking', label: 'MCR → Cam 03 Cue 02.0 – Rover Docking', category: 'mcr', tags: ['mcr', 'cam03', 'rover', 'docking'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_03.0_trinity_chase', label: 'MCR → Cam 03 Cue 03.0 – Trinity Chase', category: 'mcr', tags: ['mcr', 'cam03', 'trinity', 'chase'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_09.0_bio_hazard_1', label: 'MCR → Cam 03 Cue 09.0 – Bio Hazard (v1)', category: 'mcr', tags: ['mcr', 'cam03', 'bio', 'hazard'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_09.0_bio_hazard_2', label: 'MCR → Cam 03 Cue 09.0 – Bio Hazard (v2)', category: 'mcr', tags: ['mcr', 'cam03', 'bio', 'hazard'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_12.0_bsl_4_lab_1', label: 'MCR → Cam 03 Cue 12.0 – BSL-4 Lab (v1)', category: 'mcr', tags: ['mcr', 'cam03', 'bsl4', 'lab'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_12.0_bsl_4_lab_2', label: 'MCR → Cam 03 Cue 12.0 – BSL-4 Lab (v2)', category: 'mcr', tags: ['mcr', 'cam03', 'bsl4', 'lab'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_15.0_bsl_4_airlock_1', label: 'MCR → Cam 03 Cue 15.0 – BSL-4 Airlock (v1)', category: 'mcr', tags: ['mcr', 'cam03', 'bsl4', 'airlock'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_15.0_bsl_4_airlock_2', label: 'MCR → Cam 03 Cue 15.0 – BSL-4 Airlock (v2)', category: 'mcr', tags: ['mcr', 'cam03', 'bsl4', 'airlock'] },
    { id: 'camplot_studio_v2_live_mcr_switcher_transited_to_cam_03_cue_18.0_sample_archive', label: 'MCR → Cam 03 Cue 18.0 – Sample Archive', category: 'mcr', tags: ['mcr', 'cam03', 'sample', 'archive'] },
    { id: 'camplot_studio_v2_master_as_run_log_export_post_show_dossier_cue_20.0_complete', label: 'Master As-Run Log Export – Post-Show Dossier Cue 20.0', category: 'system', tags: ['as-run', 'log', 'export', 'dossier'] },
    { id: 'camplot_studio_v2_master_broadcast_outro_credit_roll_cue_08.0_active', label: 'Master Broadcast Outro – Credit Roll Cue 08.0 Active', category: 'broadcast', tags: ['outro', 'credit', 'roll'] },
    { id: 'camplot_studio_v2_master_mcr_cold_shutdown_standby_dormant_system_halted', label: 'Master MCR Cold Shutdown – Standby Dormant System Halted', category: 'system', tags: ['shutdown', 'cold', 'dormant'] },
    { id: 'camplot_studio_v2_master_post_show_audit_dossier_handover_reconciliation', label: 'Master Post-Show Audit – Dossier Handover & Reconciliation', category: 'system', tags: ['post-show', 'audit', 'dossier'] },
    { id: 'camplot_studio_v2_mcr_multiviewer_16_grid_tally_wall', label: 'MCR Multiviewer – 16-Grid Tally Wall', category: 'mcr', tags: ['multiviewer', '16-grid', 'tally', 'wall'] },
    { id: 'camplot_studio_v2_mcr_workstation_safe_power_down_shutdown_protocol', label: 'MCR Workstation – Safe Power Down Shutdown', category: 'mcr', tags: ['mcr', 'workstation', 'shutdown'] },
    { id: 'camplot_studio_v2_moderator_wrap_up_outro_sequence_cue_07.3_active', label: 'Moderator Wrap-Up Outro Sequence – Cue 07.3', category: 'broadcast', tags: ['moderator', 'wrap-up', 'outro'] },
    { id: 'camplot_studio_v2_multi_rig_tracking_latency_ptp_phase_sync_master', label: 'Multi-Rig Tracking Latency – PTP Phase Sync Master', category: 'calibration', tags: ['multi-rig', 'tracking', 'latency', 'ptp', 'sync'] },
    { id: 'camplot_studio_v2_ndisplay_node_cluster_led_sub_pixel_warp_calibration', label: 'nDisplay Node Cluster – LED Sub-Pixel Warp Calibration', category: 'calibration', tags: ['ndisplay', 'led', 'warp', 'calibration'] },
    { id: 'camplot_studio_v2_on_air_graphics_slide_keynote_trigger_cue_06.2_active', label: 'On-Air Graphics Slide – Keynote Trigger Cue 06.2', category: 'live', tags: ['graphics', 'slide', 'keynote'] },
    { id: 'camplot_studio_v2_optical_flash_pulse_sync_photodiode_latency_probe_inspector', label: 'Optical Flash Pulse Sync – Photodiode Latency Probe Inspector', category: 'calibration', tags: ['optical', 'flash', 'pulse', 'sync', 'latency'] },
    { id: 'camplot_studio_v2_overhead_ptz_take_cue_04_active', label: 'Overhead PTZ Take – Cue 04 Active', category: 'live', tags: ['overhead', 'ptz', 'take'] },
    { id: 'camplot_studio_v2_panel_discussion_transition_cue_07.0_cam_03_jib_cam_04_wide', label: 'Panel Discussion Transition – Cam 03 Jib + Cam 04 Wide', category: 'live', tags: ['panel', 'discussion', 'transition', 'jib', 'wide'] },
    { id: 'camplot_studio_v2_panel_discussion_transition_variant_1_mcr_switcher_multiview', label: 'Panel Discussion Transition – MCR Switcher Multiview (v1)', category: 'mcr', tags: ['panel', 'discussion', 'multiview', 'mcr'] },
    { id: 'camplot_studio_v2_panel_discussion_transition_variant_2_spatial_cad_frustum', label: 'Panel Discussion Transition – Spatial CAD Frustum (v2)', category: '3d', tags: ['panel', 'discussion', 'cad', 'frustum'] },
    { id: 'camplot_studio_v2_panel_discussion_transition_variant_3_timeline_rundown', label: 'Panel Discussion Transition – Timeline Rundown (v3)', category: 'live', tags: ['panel', 'discussion', 'timeline', 'rundown'] },
    { id: 'camplot_studio_v2_post_show_wrap_master_off_air_archive_cue_09.0_complete', label: 'Post-Show Wrap Master – Off-Air Archive Cue 09.0', category: 'system', tags: ['post-show', 'wrap', 'off-air', 'archive'] },
    { id: 'camplot_studio_v2_quad_lower_third_on_air_cue_07.05_active', label: 'Quad Lower Third On-Air – Cue 07.05 Active', category: 'live', tags: ['quad', 'lower-third', 'on-air'] },
    { id: 'camplot_studio_v2_single_lower_third_active_prof._elena_vance_speaking', label: 'Single Lower Third Active – Prof. Elena Vance Speaking', category: 'live', tags: ['lower-third', 'single', 'speaker'] },
    { id: 'camplot_studio_v2_slide_05_active_lower_third_animated_out_cue_06.3', label: 'Slide 05 Active – Lower Third Animated Out Cue 06.3', category: 'live', tags: ['slide', 'lower-third', 'animated'] },
    { id: 'camplot_studio_v2_smpte_st_2059_2_calibration_master_compliance_dossier_variant', label: 'SMPTE ST 2059-2 Calibration – Master Compliance Dossier', category: 'calibration', tags: ['smpte', 'calibration', 'compliance'] },
    { id: 'camplot_studio_v2_smpte_st_2059_2_calibration_master_modular_rack_bay_variant', label: 'SMPTE ST 2059-2 Calibration – Modular Rack Bay Variant', category: 'calibration', tags: ['smpte', 'calibration', 'rack', 'bay'] },
    { id: 'camplot_studio_v2_smpte_st_2059_2_calibration_master_precision_multi_scope', label: 'SMPTE ST 2059-2 Calibration – Precision Multi-Scope', category: 'calibration', tags: ['smpte', 'calibration', 'precision', 'scope'] },
    { id: 'camplot_studio_v2_smpte_st_2059_2_calibration_variant_1_waveform_optical_strobe', label: 'SMPTE Calibration – Waveform Optical Strobe (v1)', category: 'calibration', tags: ['smpte', 'waveform', 'optical', 'strobe'] },
    { id: 'camplot_studio_v2_smpte_st_2059_2_calibration_variant_2_matrix_patchbay_signal', label: 'SMPTE Calibration – Matrix Patchbay Signal (v2)', category: 'calibration', tags: ['smpte', 'matrix', 'patchbay', 'signal'] },
    { id: 'camplot_studio_v2_smpte_st_2059_2_calibration_variant_3_tactical_field_hud', label: 'SMPTE Calibration – Tactical Field HUD (v3)', category: 'calibration', tags: ['smpte', 'tactical', 'hud', 'field'] },
    { id: 'camplot_studio_v2_specimen_transfer_valve_open_100_pneumatic_transit_cue_11.0_1', label: 'Specimen Transfer Valve Open 100% – Pneumatic Transit (v1)', category: 'bio', tags: ['specimen', 'transfer', 'valve', 'pneumatic'] },
    { id: 'camplot_studio_v2_specimen_transfer_valve_open_100_pneumatic_transit_cue_11.0_2', label: 'Specimen Transfer Valve Open 100% – Pneumatic Transit (v2)', category: 'bio', tags: ['specimen', 'transfer', 'valve'] },
    { id: 'camplot_studio_v2_spectrometry_laser_centrifuge_active_cue_12.0_1', label: 'Spectrometry Laser Centrifuge Active – Cue 12.0 (v1)', category: 'bio', tags: ['spectrometry', 'laser', 'centrifuge'] },
    { id: 'camplot_studio_v2_spectrometry_laser_centrifuge_active_cue_12.0_2', label: 'Spectrometry Laser Centrifuge Active – Cue 12.0 (v2)', category: 'bio', tags: ['spectrometry', 'laser', 'centrifuge'] },
    { id: 'camplot_studio_v2_split_2d_3d_dual_viewport', label: 'Split 2D/3D Dual Viewport', category: '3d', tags: ['split', '2d', '3d', 'dual', 'viewport'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_cue_02.0_active_cam_02_terminal', label: 'Stage B MCR – Live Switcher Cue 02.0 Cam 02 Terminal', category: 'mcr', tags: ['stage-b', 'mcr', 'switcher', 'cam02'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_dsk_1_bio_metrics_cleared_pgm_clean', label: 'Stage B MCR – DSK 1 Bio Metrics Cleared PGM Clean', category: 'mcr', tags: ['stage-b', 'dsk', 'bio-metrics', 'pgm'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_dsk_2_cleared_holographic_ar_off', label: 'Stage B MCR – DSK 2 Cleared Holographic AR Off', category: 'mcr', tags: ['stage-b', 'dsk', 'holographic', 'ar'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_node_02_re_sync_nominal_cluster', label: 'Stage B MCR – Node 02 Re-Sync Nominal Cluster', category: 'mcr', tags: ['stage-b', 'node', 'sync', 'cluster'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_ptp_100_locked_session_bravo_active', label: 'Stage B MCR – PTP 100% Locked Session Bravo Active', category: 'mcr', tags: ['stage-b', 'ptp', 'locked', 'session'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_variant_1_vision_mixer_technical', label: 'Stage B MCR – Vision Mixer Technical (v1)', category: 'mcr', tags: ['stage-b', 'vision-mixer', 'technical'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_variant_2_icvfx_led_volume_spatial', label: 'Stage B MCR – ICVFX LED Volume Spatial (v2)', category: 'mcr', tags: ['stage-b', 'icvfx', 'led', 'volume'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_variant_2_ndisplay_node_failover', label: 'Stage B MCR – nDisplay Node Failover (v2)', category: 'mcr', tags: ['stage-b', 'ndisplay', 'failover'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_variant_3_automated_rundown', label: 'Stage B MCR – Automated Rundown (v3)', category: 'mcr', tags: ['stage-b', 'automated', 'rundown'] },
    { id: 'camplot_studio_v2_stage_b_live_mcr_switcher_virtual_production_control', label: 'Stage B MCR – Virtual Production Control', category: 'mcr', tags: ['stage-b', 'virtual', 'production', 'control'] },
    { id: 'camplot_studio_v2_stage_b_mcr_switcher_dsk_1_bio_metrics_cleared_pgm_clean_feed', label: 'Stage B MCR Switcher – DSK 1 Bio Metrics Cleared PGM Clean Feed', category: 'mcr', tags: ['stage-b', 'dsk', 'bio-metrics', 'pgm'] },
    { id: 'camplot_studio_v2_stage_b_multi_rig_re_commissioning_production_setup_master', label: 'Stage B – Multi-Rig Re-Commissioning Production Setup', category: 'system', tags: ['stage-b', 'multi-rig', 'commissioning', 'setup'] },
    { id: 'camplot_studio_v2_stage_spatial_frustum_optical_distortion_inspector', label: 'Stage Spatial Frustum – Optical Distortion Inspector', category: '3d', tags: ['frustum', 'optical', 'distortion', 'inspector'] },
    { id: 'camplot_studio_v2_supersource_split_screen_side_by_side_cue_06.5', label: 'SuperSource Split Screen – Side by Side Cue 06.5', category: 'live', tags: ['supersource', 'split', 'screen', 'side-by-side'] },
    { id: 'camplot_studio_v2_virtual_production_icvfx_readiness_inspector', label: 'Virtual Production ICVFX – Readiness Inspector', category: 'broadcast', tags: ['virtual', 'production', 'icvfx', 'readiness'] },
    { id: 'three.js', label: 'Three.js 3D Viewport Engine', category: '3d', tags: ['three.js', '3d', 'engine', 'viewport', 'webgl'] },
  ],

  categories: [
    { id: 'all', label: 'Semua', icon: 'grid_view', color: '#f59e0b' },
    { id: 'broadcast', label: 'Broadcast', icon: 'broadcast_on_home', color: '#ef4444' },
    { id: 'live', label: 'Live Output', icon: 'sensors', color: '#ff2442' },
    { id: 'mcr', label: 'MCR Switcher', icon: 'dashboard', color: '#00f0ff' },
    { id: '3d', label: '3D Spatial', icon: 'view_in_ar', color: '#a855f7' },
    { id: 'calibration', label: 'Kalibrasi', icon: 'tune', color: '#00f58d' },
    { id: 'simulation', label: 'Simulasi', icon: 'cameraswitch', color: '#38bdf8' },
    { id: 'bio', label: 'Bio Lab', icon: 'science', color: '#4ade80' },
    { id: 'dmx', label: 'DMX & FX', icon: 'wb_iridescent', color: '#eab308' },
    { id: 'archive', label: 'Arsip', icon: 'cloud_done', color: '#94a3b8' },
    { id: 'system', label: 'Sistem', icon: 'settings', color: '#6b7280' },
  ],

  render() {
    return `
      <div class="container" style="padding-top:20px; padding-bottom:20px;">
        <div class="page-header" style="margin-bottom:20px; align-items:flex-start;">
          <div style="display:flex; align-items:center; gap:14px;">
            <div style="width:40px; height:40px; border-radius:10px; background:linear-gradient(135deg,#00f0ff,#0070a0); display:flex; align-items:center; justify-content:center; font-weight:900; font-size:14px; color:#000; font-family:var(--font-display);">CP</div>
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h1 class="page-title" style="font-size:20px;">CAMPLOT STUDIO v2</h1>
                <span class="badge" style="background:rgba(0,240,255,0.15); color:#00f0ff; border:1px solid rgba(0,240,255,0.3); font-size:9.5px; font-weight:800;">${this.scenarios.length} SCENARIOS</span>
                <span class="badge badge-amber" style="font-size:9.5px;">BROADCAST CONTROL</span>
              </div>
              <div class="page-subtitle">MULTICAM PLOTTER · MCR SWITCHER · 3D SPATIAL · BROADCAST TELEMETRY</div>
            </div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-left:auto; margin-top:4px;">
            <button class="btn ${this.activeSubView === 'dashboard' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="CamplotView.setSubView('dashboard')">
              <span class="material-symbols-outlined" style="font-size:15px;">grid_view</span> Gallery
            </button>
            ${this.selectedScenario ? `
              <button class="btn ${this.activeSubView === 'viewer' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="CamplotView.setSubView('viewer')">
                <span class="material-symbols-outlined" style="font-size:15px;">play_circle</span> Studio Aktif
              </button>
            ` : ''}
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.syncToLiveSetup()">
              <span class="material-symbols-outlined" style="font-size:15px;">cable</span> Sync → Wire Pro
            </button>
          </div>
        </div>

        ${this.activeSubView === 'dashboard' ? this.renderGallery() : this.renderViewer()}
      </div>
    `;
  },

  setSubView(sub) {
    this.activeSubView = sub;
    App.render();
  },

  renderGallery() {
    const filtered = this.getFilteredScenarios();

    return `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:18px;">
        <div class="panel" style="padding:12px 16px; display:flex; align-items:center; gap:10px; background:linear-gradient(135deg,rgba(0,240,255,0.08),rgba(15,23,42,0.6)); border-color:rgba(0,240,255,0.2);">
          <span class="material-symbols-outlined" style="color:#00f0ff; font-size:20px;">grid_view</span>
          <div><div style="font-size:9.5px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Total Scenario</div><div style="font-size:20px; font-weight:900; color:#00f0ff; font-family:var(--font-mono);">${this.scenarios.length}</div></div>
        </div>
        <div class="panel" style="padding:12px 16px; display:flex; align-items:center; gap:10px; background:linear-gradient(135deg,rgba(255,36,66,0.08),rgba(15,23,42,0.6)); border-color:rgba(255,36,66,0.2);">
          <span class="material-symbols-outlined" style="color:#ff2442; font-size:20px;">sensors</span>
          <div><div style="font-size:9.5px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Live Output</div><div style="font-size:20px; font-weight:900; color:#ff2442; font-family:var(--font-mono);">${this.scenarios.filter(s=>s.category==='live').length}</div></div>
        </div>
        <div class="panel" style="padding:12px 16px; display:flex; align-items:center; gap:10px; background:linear-gradient(135deg,rgba(0,245,141,0.08),rgba(15,23,42,0.6)); border-color:rgba(0,245,141,0.2);">
          <span class="material-symbols-outlined" style="color:#00f58d; font-size:20px;">dashboard</span>
          <div><div style="font-size:9.5px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">MCR Switcher</div><div style="font-size:20px; font-weight:900; color:#00f58d; font-family:var(--font-mono);">${this.scenarios.filter(s=>s.category==='mcr').length}</div></div>
        </div>
        <div class="panel" style="padding:12px 16px; display:flex; align-items:center; gap:10px; background:linear-gradient(135deg,rgba(168,85,247,0.08),rgba(15,23,42,0.6)); border-color:rgba(168,85,247,0.2);">
          <span class="material-symbols-outlined" style="color:#a855f7; font-size:20px;">view_in_ar</span>
          <div><div style="font-size:9.5px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">3D & Spatial</div><div style="font-size:20px; font-weight:900; color:#a855f7; font-family:var(--font-mono);">${this.scenarios.filter(s=>s.category==='3d').length}</div></div>
        </div>
      </div>

      <div class="panel" style="padding:14px 16px; margin-bottom:14px;">
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <div style="flex:1; min-width:180px; position:relative;">
            <span class="material-symbols-outlined" style="position:absolute; left:10px; top:50%; transform:translateY(-50%); font-size:17px; color:var(--text-muted);">search</span>
            <input type="text" id="camplot-search" class="form-control" placeholder="Cari scenario..."
              style="padding:9px 12px 9px 34px; font-size:12.5px;"
              value="${this.searchQuery}"
              oninput="CamplotView.onSearch(this.value)">
          </div>
          ${this.searchQuery ? `<button class="btn btn-secondary btn-sm" onclick="CamplotView.onSearch('')"><span class="material-symbols-outlined" style="font-size:14px;">close</span></button>` : ''}
          <div style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted); white-space:nowrap;">${filtered.length}/${this.scenarios.length}</div>
        </div>
      </div>

      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:14px;">
        ${this.categories.map(cat => {
          const count = cat.id === 'all' ? this.scenarios.length : this.scenarios.filter(s => s.category === cat.id).length;
          const isActive = this.activeCategory === cat.id;
          return `<button onclick="CamplotView.setCategory('${cat.id}')" style="display:flex; align-items:center; gap:4px; padding:5px 11px; border-radius:5px; font-size:11px; font-weight:600; cursor:pointer; transition:all 0.15s; border:1px solid ${isActive ? cat.color : 'var(--surface-border)'}; background:${isActive ? cat.color + '22' : 'var(--surface-ground)'}; color:${isActive ? cat.color : 'var(--text-secondary)'};">
            <span class="material-symbols-outlined" style="font-size:13px;">${cat.icon}</span>${cat.label} <span style="font-family:var(--font-mono); font-size:9px; opacity:0.7;">${count}</span>
          </button>`;
        }).join('')}
      </div>

      ${filtered.length === 0 ? `
        <div style="padding:60px 20px; text-align:center; color:var(--text-muted);">
          <span class="material-symbols-outlined" style="font-size:48px; opacity:0.3; display:block; margin-bottom:12px; color:#00f0ff;">search_off</span>
          <div style="font-size:14px; font-weight:700; color:var(--text-secondary);">Tidak ada scenario yang cocok</div>
        </div>
      ` : `
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(270px, 1fr)); gap:12px;">
          ${filtered.map((s, idx) => this.renderScenarioCard(s, idx)).join('')}
        </div>
      `}
    `;
  },

  renderScenarioCard(scenario, idx) {
    const catData = this.categories.find(c => c.id === scenario.category) || this.categories[0];
    const isSelected = this.selectedScenario && this.selectedScenario.id === scenario.id;
    const previewUrl = `/camplot-studio/${encodeURIComponent(scenario.id)}/screen.png`;
    return `
      <div onclick="CamplotView.openScenario('${scenario.id}')"
        style="position:relative; background:var(--surface-ground); border:1px solid ${isSelected ? '#00f0ff' : 'var(--surface-border)'}; border-radius:10px; overflow:hidden; cursor:pointer; transition:all 0.2s; ${isSelected ? 'box-shadow:0 0 12px rgba(0,240,255,0.2);' : ''}"
        onmouseover="this.style.borderColor='${catData.color}'; this.style.transform='translateY(-2px)'"
        onmouseout="this.style.borderColor='${isSelected ? '#00f0ff' : 'var(--surface-border)'}'; this.style.transform='none'">
        <div style="height:110px; background:#0d1424; position:relative; overflow:hidden; border-bottom:1px solid var(--surface-border);">
          <img src="${previewUrl}" alt="${scenario.label}" style="width:100%; height:100%; object-fit:cover; opacity:0.85;" onerror="this.style.display='none'">
          <div style="position:absolute; top:7px; right:7px; padding:2px 7px; border-radius:3px; font-size:9px; font-weight:800; text-transform:uppercase; font-family:var(--font-mono); background:${catData.color}22; color:${catData.color}; border:1px solid ${catData.color}44;">${catData.label}</div>
          <div style="position:absolute; top:7px; left:7px; font-family:var(--font-mono); font-size:8.5px; color:rgba(255,255,255,0.3);">#${String(idx + 1).padStart(3, '0')}</div>
          ${isSelected ? `<div style="position:absolute; bottom:7px; right:7px; padding:2px 7px; border-radius:3px; font-size:8.5px; font-weight:800; font-family:var(--font-mono); background:rgba(0,240,255,0.2); color:#00f0ff; border:1px solid #00f0ff;">AKTIF</div>` : ''}
        </div>
        <div style="padding:11px 13px;">
          <div style="font-size:11.5px; font-weight:700; color:var(--text-primary); line-height:1.4; margin-bottom:7px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${scenario.label}</div>
          <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:9px;">
            ${scenario.tags.slice(0, 3).map(t => `<span style="font-size:9px; padding:1px 6px; border-radius:3px; background:rgba(255,255,255,0.04); color:var(--text-muted); font-family:var(--font-mono); border:1px solid rgba(255,255,255,0.07);">${t}</span>`).join('')}
          </div>
          <div style="display:flex; gap:5px;">
            <button class="btn btn-primary btn-sm" style="flex:1; font-size:11px; padding:5px 8px;" onclick="event.stopPropagation(); CamplotView.openScenario('${scenario.id}')">
              <span class="material-symbols-outlined" style="font-size:13px;">play_circle</span> Buka Studio
            </button>
            <button class="btn btn-secondary btn-sm" style="padding:5px 8px;" onclick="event.stopPropagation(); CamplotView.openFullscreen('${scenario.id}')" title="Tab Baru">
              <span class="material-symbols-outlined" style="font-size:13px;">open_in_new</span>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  renderViewer() {
    if (!this.selectedScenario) { this.activeSubView = 'dashboard'; return this.renderGallery(); }
    const s = this.selectedScenario;
    const catData = this.categories.find(c => c.id === s.category) || this.categories[0];
    const iframeSrc = `/camplot-studio/${encodeURIComponent(s.id)}/code.html`;
    const sim = this.simState;

    return `
      <!-- Top Title & Navigation Bar -->
      <div class="panel" style="margin-bottom:10px; padding:12px 16px;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="CamplotView.setSubView('dashboard')">
            <span class="material-symbols-outlined" style="font-size:14px;">arrow_back</span> Gallery
          </button>
          <div style="flex:1;"><div style="font-weight:700; font-size:12.5px; color:var(--text-primary);">${s.label}</div><div style="font-size:10px; color:${catData.color}; font-family:var(--font-mono); text-transform:uppercase;">${catData.label}</div></div>
          <div style="display:flex; gap:5px;">
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.openFullscreen('${s.id}')"><span class="material-symbols-outlined" style="font-size:14px;">open_in_new</span> Fullscreen</button>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.prevScenario()" title="Sebelumnya"><span class="material-symbols-outlined" style="font-size:14px;">chevron_left</span></button>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.nextScenario()" title="Berikutnya"><span class="material-symbols-outlined" style="font-size:14px;">chevron_right</span></button>
          </div>
        </div>
      </div>

      <!-- Master Broadcast Simulation Control Bar -->
      <div class="panel" style="margin-bottom:10px; padding:10px 14px; background:linear-gradient(180deg, #111827, #0b0f19); border-color:rgba(0,240,255,0.25);">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <!-- Tally Bus / Switcher Simulation -->
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); font-weight:700; text-transform:uppercase;">TALLY BUS:</span>
            <button class="btn btn-sm ${sim.pgm === 'CAM 01' ? 'btn-danger' : 'btn-secondary'}" onclick="CamplotView.setCameraTally('CAM 01')" style="padding:4px 9px; font-size:10.5px; font-family:var(--font-mono); font-weight:800; ${sim.pgm === 'CAM 01' ? 'box-shadow:0 0 10px rgba(239,68,68,0.5);' : ''}">
              ${sim.pgm === 'CAM 01' ? '● CAM 1 PGM' : (sim.pvw === 'CAM 01' ? 'CAM 1 PVW' : 'CAM 1')}
            </button>
            <button class="btn btn-sm ${sim.pgm === 'CAM 02' ? 'btn-danger' : (sim.pvw === 'CAM 02' ? 'btn-primary' : 'btn-secondary')}" onclick="CamplotView.setCameraTally('CAM 02')" style="padding:4px 9px; font-size:10.5px; font-family:var(--font-mono); font-weight:800; ${sim.pvw === 'CAM 02' && sim.pgm !== 'CAM 02' ? 'background:rgba(0,245,141,0.15); color:#00f58d; border-color:rgba(0,245,141,0.4);' : ''}">
              ${sim.pgm === 'CAM 02' ? '● CAM 2 PGM' : (sim.pvw === 'CAM 02' ? 'CAM 2 PVW' : 'CAM 2')}
            </button>
            <button class="btn btn-sm ${sim.pgm === 'CAM 03' ? 'btn-danger' : (sim.pvw === 'CAM 03' ? 'btn-primary' : 'btn-secondary')}" onclick="CamplotView.setCameraTally('CAM 03')" style="padding:4px 9px; font-size:10.5px; font-family:var(--font-mono); font-weight:700;">
              ${sim.pgm === 'CAM 03' ? '● CAM 3 JIB' : (sim.pvw === 'CAM 03' ? 'CAM 3 PVW' : 'CAM 3 JIB')}
            </button>
            <button class="btn btn-sm ${sim.pgm === 'CAM 04' ? 'btn-danger' : (sim.pvw === 'CAM 04' ? 'btn-primary' : 'btn-secondary')}" onclick="CamplotView.setCameraTally('CAM 04')" style="padding:4px 9px; font-size:10.5px; font-family:var(--font-mono); font-weight:700;">
              ${sim.pgm === 'CAM 04' ? '● CAM 4 PTZ' : (sim.pvw === 'CAM 04' ? 'CAM 4 PVW' : 'CAM 4 PTZ')}
            </button>
            <button class="btn btn-primary btn-sm" onclick="CamplotView.triggerTakeCut()" style="padding:4px 11px; font-size:10.5px; font-family:var(--font-mono); font-weight:800; background:linear-gradient(135deg, #00f0ff, #0099ff); color:#000;">
              ⚡ TAKE / CUT
            </button>
          </div>

          <!-- Optics & Intercom Controls -->
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); font-weight:700; text-transform:uppercase;">OPTICS:</span>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.setFocalPreset(24)" style="padding:3px 7px; font-size:10px; font-family:var(--font-mono); ${sim.focalLength===24 ? 'border-color:#00f0ff; color:#00f0ff;' : ''}">24mm</button>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.setFocalPreset(50)" style="padding:3px 7px; font-size:10px; font-family:var(--font-mono); ${sim.focalLength===50 ? 'border-color:#00f0ff; color:#00f0ff;' : ''}">50mm</button>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.setFocalPreset(85)" style="padding:3px 7px; font-size:10px; font-family:var(--font-mono); ${sim.focalLength===85 ? 'border-color:#00f0ff; color:#00f0ff;' : ''}">85mm</button>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.setFocalPreset(135)" style="padding:3px 7px; font-size:10px; font-family:var(--font-mono); ${sim.focalLength===135 ? 'border-color:#00f0ff; color:#00f0ff;' : ''}">135mm</button>
            <div style="width:1px; height:18px; background:var(--surface-border); margin:0 3px;"></div>
            <button class="btn btn-sm ${sim.intercom ? 'btn-success' : 'btn-secondary'}" onclick="CamplotView.toggleIntercom()" style="padding:4px 9px; font-size:10.5px; font-weight:700; ${sim.intercom ? 'background:#00e382; color:#00210e; border-color:#00e382;' : ''}">
              ${sim.intercom ? '🎙️ TALKING...' : '🎙️ Intercom'}
            </button>
            <button class="btn btn-secondary btn-sm" onclick="CamplotView.exportPlotJson()" style="padding:4px 9px; font-size:10.5px;">
              <span class="material-symbols-outlined" style="font-size:13px;">download</span> Plot JSON
            </button>
            <button class="btn btn-sm ${sim.blackout ? 'btn-danger' : 'btn-secondary'}" onclick="CamplotView.toggleBlackout()" style="padding:4px 9px; font-size:10.5px;">
              ${sim.blackout ? '💡 Restore DMX' : '⚠️ Blackout'}
            </button>
          </div>
        </div>
      </div>

      <!-- Studio Live Frame Container -->
      <div class="panel" style="padding:0; overflow:hidden; border-radius:10px; position:relative; ${sim.blackout ? 'filter:brightness(0.08); transition:filter 0.3s;' : 'transition:filter 0.3s;'}">
        <div style="background:#080c14; padding:7px 13px; display:flex; align-items:center; gap:7px; border-bottom:1px solid var(--surface-border);">
          <span style="width:9px;height:9px;border-radius:50%;background:#ff2442;display:inline-block;"></span>
          <span style="width:9px;height:9px;border-radius:50%;background:#ffb800;display:inline-block;"></span>
          <span style="width:9px;height:9px;border-radius:50%;background:#00f58d;display:inline-block;"></span>
          <span style="font-family:var(--font-mono); font-size:9.5px; color:var(--text-muted); margin-left:5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:400px;">/camplot-studio/${encodeURIComponent(s.id)}/code.html</span>
          <span class="badge" style="margin-left:auto; flex-shrink:0; background:rgba(255,36,66,0.15); color:#ff2442; border:1px solid rgba(255,36,66,0.3); font-size:8.5px; font-weight:800;">● LIVE STUDIO ACTIVE</span>
        </div>
        <div id="camplot-iframe-loading" style="position:absolute;inset:0;top:33px;display:flex;align-items:center;justify-content:center;background:#080c14;z-index:10;pointer-events:none;">
          <div style="text-align:center;color:var(--text-muted);">
            <span class="material-symbols-outlined" style="font-size:32px;color:#00f0ff;animation:spin 1.5s linear infinite;display:block;margin-bottom:8px;">refresh</span>
            <div style="font-family:var(--font-mono);font-size:10.5px;">Memuat CamPlot Studio & Menginjeksi Mesin Simulasi...</div>
          </div>
        </div>
        <iframe id="camplot-studio-iframe" src="${iframeSrc}"
          style="width:100%; height:calc(100vh - 280px); min-height:600px; border:none; display:block; background:#080c14;"
          allow="fullscreen"
          onload="CamplotView.onIframeLoaded(this)">
        </iframe>
      </div>

      <!-- Quick Navigation Slider -->
      <div style="margin-top:12px;">
        <div style="font-size:10.5px; color:var(--text-muted); font-weight:700; text-transform:uppercase; margin-bottom:7px; font-family:var(--font-mono);">Navigasi Cepat Skenario</div>
        <div style="display:flex; gap:7px; overflow-x:auto; padding-bottom:4px;">
          ${this.scenarios.slice(0, 10).map(sc => `
            <div onclick="CamplotView.openScenario('${sc.id}')"
              style="flex-shrink:0; width:120px; cursor:pointer; background:var(--surface-ground); border:1px solid ${sc.id===s.id ? '#00f0ff' : 'var(--surface-border)'}; border-radius:6px; overflow:hidden; transition:all 0.15s;"
              onmouseover="this.style.borderColor='var(--primary-amber)'"
              onmouseout="this.style.borderColor='${sc.id===s.id ? '#00f0ff' : 'var(--surface-border)'}'">
              <div style="height:65px; background:#0d1424; overflow:hidden;">
                <img src="/camplot-studio/${encodeURIComponent(sc.id)}/screen.png" style="width:100%;height:100%;object-fit:cover;opacity:0.7;" onerror="this.style.display='none'">
              </div>
              <div style="padding:4px 6px; font-size:9.5px; color:var(--text-secondary); line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${sc.label}</div>
            </div>
          `).join('')}
          <div onclick="CamplotView.setSubView('dashboard')"
            style="flex-shrink:0; width:120px; cursor:pointer; background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:6px; display:flex; align-items:center; justify-content:center; min-height:100px; flex-direction:column; gap:4px;"
            onmouseover="this.style.borderColor='var(--primary-amber)'"
            onmouseout="this.style.borderColor='var(--surface-border)'">
            <span class="material-symbols-outlined" style="font-size:22px; color:var(--primary-amber);">grid_view</span>
            <span style="font-size:9px; color:var(--text-muted); text-align:center; padding:0 6px;">Semua +${this.scenarios.length - 10}</span>
          </div>
        </div>
      </div>
    `;
  },

  // ─── Simulation Engine & Event Handlers ─────────────────────────────────────
  simState: {
    pgm: 'CAM 01',
    pvw: 'CAM 02',
    focalLength: 50,
    aperture: 2.8,
    pan: 32.5,
    tilt: -8.2,
    intercom: false,
    blackout: false
  },

  onIframeLoaded(iframe) {
    const loader = document.getElementById('camplot-iframe-loading');
    if (loader) loader.style.display = 'none';
    this.injectSimulationEngine(iframe);
  },

  injectSimulationEngine(iframe) {
    try {
      const doc = iframe.contentDocument || iframe.contentWindow.document;
      if (!doc) return;

      // 1. Inject Styles into iframe
      if (!doc.getElementById('camplot-sim-style')) {
        const style = doc.createElement('style');
        style.id = 'camplot-sim-style';
        style.textContent = `
          button, a, input[type="range"] {
            cursor: pointer !important;
            transition: all 0.15s ease !important;
          }
          button:hover, a:hover {
            filter: brightness(1.2) !important;
            outline: 1px solid rgba(0,240,255,0.4) !important;
          }
          button:active, a:active {
            transform: scale(0.96) !important;
          }
          #sim-hud-toast {
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(10, 14, 22, 0.94);
            color: #00f0ff;
            border: 1px solid rgba(0, 240, 255, 0.5);
            padding: 8px 18px;
            border-radius: 6px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.5px;
            z-index: 999999;
            box-shadow: 0 4px 20px rgba(0,0,0,0.85);
            display: none;
            pointer-events: none;
            align-items: center;
            gap: 8px;
          }
        `;
        doc.head.appendChild(style);
      }

      // 2. Inject Toast Container if not exists
      let toastEl = doc.getElementById('sim-hud-toast');
      if (!toastEl) {
        toastEl = doc.createElement('div');
        toastEl.id = 'sim-hud-toast';
        doc.body.appendChild(toastEl);
      }

      // 3. Audio Synth Helper (Web Audio API)
      const playBeep = (freq = 880, duration = 0.08, type = 'sine') => {
        try {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (!AudioContext) return;
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + duration);
        } catch(e) {}
      };

      // 4. Show HUD Toast Function
      let toastTimer = null;
      const showHudToast = (msg, icon = '⚡', color = '#00f0ff') => {
        toastEl.innerHTML = `<span style="color:${color};font-size:13px;">${icon}</span> <span>${msg}</span>`;
        toastEl.style.borderColor = color;
        toastEl.style.display = 'flex';
        playBeep(icon === '🔴' ? 520 : (icon === '🎙️' ? 1200 : 880), 0.07);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toastEl.style.display = 'none';
        }, 2200);
      };

      // 5. Attach listeners to all buttons
      const buttons = doc.querySelectorAll('button');
      buttons.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const txt = (btn.textContent || '').trim().replace(/\s+/g, ' ');

          // Case A: Focal presets (24mm, 28mm, 50mm, 85mm, 135mm)
          const focalMatch = txt.match(/(\d+)\s*mm/i);
          if (focalMatch) {
            const mm = parseInt(focalMatch[1], 10);
            const range = doc.querySelector('input[type="range"]');
            if (range) {
              range.value = mm;
              range.dispatchEvent(new Event('input', { bubbles: true }));
            }
            doc.querySelectorAll('*').forEach(el => {
              if (el.children.length === 0 && el.textContent.includes('mm') && (el.textContent.includes('OPTICAL') || el.textContent.includes('MOTOR'))) {
                el.textContent = `${mm}mm (${(mm/24).toFixed(1)}x OPTICAL)`;
              }
            });
            buttons.forEach(b => {
              if (b.textContent.includes('mm')) {
                b.style.borderColor = 'rgba(59, 73, 75, 0.8)';
                b.style.background = 'transparent';
                b.style.color = '#b9cacb';
              }
            });
            btn.style.borderColor = '#00f0ff';
            btn.style.background = 'rgba(0, 240, 255, 0.2)';
            btn.style.color = '#00f0ff';
            showHudToast(`LENS MOTOR: ${mm}mm Preset Engaged`, '🔭', '#00f0ff');
            return;
          }

          // Case B: Intercom talk
          if (txt.includes('INTERCOM') || txt.includes('TALK')) {
            const isLive = btn.dataset.talking === 'true';
            btn.dataset.talking = isLive ? 'false' : 'true';
            btn.style.background = isLive ? '' : '#00e382';
            btn.style.color = isLive ? '' : '#00210e';
            btn.style.borderColor = isLive ? '' : '#00e382';
            btn.textContent = isLive ? 'INTERCOM TALK' : 'TALKING [LIVE LINK]';
            showHudToast(isLive ? 'Intercom Channel Muted' : 'Intercom Channel 1 [TRANSMITTING LIVE]', isLive ? '🔇' : '🎙️', isLive ? '#ffb4ab' : '#00e382');
            playBeep(isLive ? 440 : 1200, 0.12, 'square');
            return;
          }

          // Case C: PTZ Pan / Tilt arrows
          if (btn.querySelector('[data-icon*="arrow"]') || btn.querySelector('.material-symbols-outlined') || txt.includes('arrow') || txt.includes('+0.5') || txt.includes('-0.5')) {
            doc.querySelectorAll('*').forEach(el => {
              if (el.children.length === 0 && (el.textContent.includes('°') || el.textContent.includes('??'))) {
                let deg = parseFloat(el.textContent) || 0;
                deg += (Math.random() * 2 - 1);
                el.textContent = (deg >= 0 ? '+' : '') + deg.toFixed(2) + '°';
              }
            });
            showHudToast(`PTZ Motor Pan/Tilt Shift Adjusted`, '🎥', '#00f0ff');
            playBeep(660, 0.05);
            return;
          }

          // Case D: Export buttons (PDF, XLSX, UNREAL)
          if (txt.includes('PDF') || txt.includes('XLSX') || txt.includes('UNREAL') || txt.includes('EXPORT') || txt.includes('RECEIPT')) {
            const ext = txt.includes('PDF') ? 'pdf' : (txt.includes('XLSX') ? 'xlsx' : 'json');
            const filename = `CamPlot_Export_${Date.now()}.${ext}`;
            const dummyData = JSON.stringify({
              system: "CamPlot Studio v2",
              scenario: s.label,
              timestamp: new Date().toISOString(),
              smpteTimecode: doc.getElementById('smpteTimecode')?.textContent || "01:24:52:45",
              exportType: txt,
              activeCamera: "CAM 01",
              status: "OFFICIAL_BROADCAST_PASS"
            }, null, 2);
            const blob = new Blob([dummyData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = doc.createElement('a');
            a.href = url;
            a.download = filename;
            doc.body.appendChild(a);
            a.click();
            doc.body.removeChild(a);
            URL.revokeObjectURL(url);
            showHudToast(`Export Selesai: ${filename}`, '📥', '#07f68e');
            playBeep(1000, 0.15);
            return;
          }

          // Case E: Switcher buttons (CAM 01, CAM 02, etc.)
          if (txt.includes('CAM 0') || txt.includes('CAM 1') || txt.includes('PGM') || txt.includes('PVW')) {
            showHudToast(`Master Switcher: Active ${txt}`, '🔴', '#ff2442');
            playBeep(750, 0.08, 'sawtooth');
            return;
          }

          // Default fallback for any other button
          showHudToast(`Triggered: ${txt.substring(0, 24)}`, '⚡', '#00f0ff');
          playBeep(800, 0.06);
        });
      });

      // 6. Range slider listener
      const sliders = doc.querySelectorAll('input[type="range"]');
      sliders.forEach(sl => {
        sl.addEventListener('input', () => {
          doc.querySelectorAll('*').forEach(el => {
            if (el.children.length === 0 && el.textContent.includes('mm') && (el.textContent.includes('OPTICAL') || el.textContent.includes('MOTOR'))) {
              el.textContent = `${sl.value}mm (${(sl.value/24).toFixed(1)}x OPTICAL)`;
            }
          });
        });
      });

    } catch(err) {
      console.warn('Simulation Engine Injection Error:', err);
    }
  },

  setCameraTally(camId) {
    if (this.simState.pgm === camId) return;
    this.simState.pvw = this.simState.pgm;
    this.simState.pgm = camId;
    Toast.show(`TALLY SWITCH: ${camId} adalah PGM (ON-AIR LIVE)`, 'danger', 2500);
    this.updateIframeTally(camId);
    App.render();
  },

  triggerTakeCut() {
    const prevPgm = this.simState.pgm;
    this.simState.pgm = this.simState.pvw;
    this.simState.pvw = prevPgm;
    Toast.show(`⚡ TAKE / CUT TRANSITION: ${this.simState.pgm} ON-AIR`, 'cyan', 2500);
    this.updateIframeTally(this.simState.pgm);
    App.render();
  },

  updateIframeTally(camId) {
    try {
      const iframe = document.getElementById('camplot-studio-iframe');
      if (!iframe) return;
      const doc = iframe.contentDocument || iframe.contentWindow.document;
      if (!doc) return;
      doc.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && (el.textContent.includes('PGM') || el.textContent.includes('LIVE'))) {
          el.textContent = `PGM: ${camId} (ACTIVE LIVE)`;
        }
      });
    } catch(e) {}
  },

  setFocalPreset(mm) {
    this.simState.focalLength = mm;
    Toast.show(`Optik Kamera: ${mm}mm Preset Terpasang`, 'cyan', 2000);
    try {
      const iframe = document.getElementById('camplot-studio-iframe');
      if (!iframe) return;
      const doc = iframe.contentDocument || iframe.contentWindow.document;
      if (!doc) return;
      const range = doc.querySelector('input[type="range"]');
      if (range) {
        range.value = mm;
        range.dispatchEvent(new Event('input', { bubbles: true }));
      }
      doc.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && el.textContent.includes('mm') && (el.textContent.includes('OPTICAL') || el.textContent.includes('MOTOR'))) {
          el.textContent = `${mm}mm (${(mm/24).toFixed(1)}x OPTICAL)`;
        }
      });
    } catch(e) {}
    App.render();
  },

  toggleIntercom() {
    this.simState.intercom = !this.simState.intercom;
    Toast.show(this.simState.intercom ? '🎙️ Intercom Terbuka: Transmitting Audio...' : '🔇 Intercom Dimatikan', this.simState.intercom ? 'success' : 'secondary', 2000);
    App.render();
  },

  toggleBlackout() {
    this.simState.blackout = !this.simState.blackout;
    Toast.show(this.simState.blackout ? '⚠️ EMERGENCY BLACKOUT DIPICU' : '💡 Pencahayaan DMX Dipulihkan', this.simState.blackout ? 'danger' : 'success', 3000);
    App.render();
  },

  exportPlotJson() {
    const s = this.selectedScenario || { label: 'CamPlot Live Scenario', id: 'camplot_scenario' };
    const exportObj = {
      project: "Studio OS CamPlot v2",
      scenario: s.label,
      scenarioId: s.id,
      timestamp: new Date().toISOString(),
      activePgm: this.simState.pgm,
      activePvw: this.simState.pvw,
      focalLengthMm: this.simState.focalLength,
      intercomStatus: this.simState.intercom ? "LIVE_TRANSMIT" : "MUTED",
      blackoutState: this.simState.blackout ? "EMERGENCY_ON" : "NORMAL",
      cameras: [
        { id: "CAM1", name: "Center Jib", lens: `${this.simState.focalLength}mm`, tally: this.simState.pgm === 'CAM 01' ? 'LIVE' : 'STANDBY' },
        { id: "CAM2", name: "Left Stage", lens: "70-200mm", tally: this.simState.pgm === 'CAM 02' ? 'LIVE' : 'STANDBY' },
        { id: "CAM3", name: "Right Stage", lens: "50mm", tally: this.simState.pgm === 'CAM 03' ? 'LIVE' : 'STANDBY' },
        { id: "CAM4", name: "Overhead PTZ", lens: "24-70mm", tally: this.simState.pgm === 'CAM 04' ? 'LIVE' : 'STANDBY' }
      ]
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CamPlot_${s.id}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    Toast.show(`File ${a.download} berhasil diekspor!`, 'success', 3000);
  },

  onSearch(q) {
    this.searchQuery = q;
    App.render();
  },

  setCategory(cat) {
    this.activeCategory = cat;
    App.render();
  },

  getFilteredScenarios() {
    let list = this.scenarios;
    if (this.activeCategory !== 'all') list = list.filter(s => s.category === this.activeCategory);
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(s => s.label.toLowerCase().includes(q) || s.tags.some(t => t.includes(q)) || s.category.includes(q));
    }
    return list;
  },

  openScenario(id) {
    const s = this.scenarios.find(sc => sc.id === id);
    if (!s) return;
    this.selectedScenario = s;
    this.activeSubView = 'viewer';
    App.render();
    setTimeout(() => {
      Toast.show('Memuat: ' + s.label, 'cyan', 2000);
    }, 50);
  },

  openFullscreen(id) {
    window.open(`/camplot-studio/${encodeURIComponent(id)}/code.html`, '_blank');
  },

  prevScenario() {
    if (!this.selectedScenario) return;
    const idx = this.scenarios.findIndex(s => s.id === this.selectedScenario.id);
    this.openScenario(this.scenarios[idx > 0 ? idx - 1 : this.scenarios.length - 1].id);
  },

  nextScenario() {
    if (!this.selectedScenario) return;
    const idx = this.scenarios.findIndex(s => s.id === this.selectedScenario.id);
    this.openScenario(this.scenarios[idx < this.scenarios.length - 1 ? idx + 1 : 0].id);
  },

  syncToLiveSetup() {
    Toast.show('Sinkronisasi ke Wire Pro Live Setup...', 'cyan');
    App.navigate('livesetup');
  }
};
