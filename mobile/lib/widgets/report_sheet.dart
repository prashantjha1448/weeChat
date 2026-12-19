import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../config/app_theme.dart';
import '../services/api_client.dart';

/// Modal bottom sheet to report a user cleanly and trigger auto-disconnect.
Future<bool> showReportUserSheet(
  BuildContext context, {
  required String reportedUserId,
  required String reportedName,
  String? callSessionId,
}) async {
  final result = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (ctx) => _ReportSheetBody(
      reportedUserId: reportedUserId,
      reportedName: reportedName,
      callSessionId: callSessionId,
    ),
  );
  return result == true;
}

class _ReportSheetBody extends StatefulWidget {
  final String reportedUserId;
  final String reportedName;
  final String? callSessionId;

  const _ReportSheetBody({
    required this.reportedUserId,
    required this.reportedName,
    this.callSessionId,
  });

  @override
  State<_ReportSheetBody> createState() => _ReportSheetBodyState();
}

class _ReportSheetBodyState extends State<_ReportSheetBody> {
  String _selectedReason = AppConfig.reportReasons.first;
  final _detailsController = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _detailsController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_submitting) return;
    setState(() => _submitting = true);
    try {
      await ApiClient.instance.dio.post(
        'reports/',
        data: {
          'reportedUserId': widget.reportedUserId,
          'reason': _selectedReason,
          'details': _detailsController.text.trim(),
          if (widget.callSessionId != null && widget.callSessionId!.isNotEmpty)
            'callSessionId': widget.callSessionId,
        },
      );
      if (mounted) {
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(ApiClient.extractErrorMessage(e, fallback: 'Failed to submit report')),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 16, 20, 20 + bottomInset),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 16),
                decoration: BoxDecoration(
                  color: Colors.black12,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            Text(
              'Report this user',
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Reporting ${widget.reportedName}. Submitting ends any active call and blocks future matching.',
              style: const TextStyle(fontSize: 13, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 14),
            RadioGroup<String>(
              groupValue: _selectedReason,
              onChanged: (val) {
                if (val != null) setState(() => _selectedReason = val);
              },
              child: Column(
                children: AppConfig.reportReasons.map((reason) {
                  return RadioListTile<String>(
                    value: reason,
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    activeColor: AppColors.textPrimary,
                    title: Text(
                      reason,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: AppColors.textPrimary,
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Additional details (optional)',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            TextField(
              controller: _detailsController,
              maxLines: 3,
              maxLength: 500,
              decoration: const InputDecoration(
                hintText: 'Describe what happened...',
              ),
            ),
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _submitting ? null : _submit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.danger,
                  foregroundColor: Colors.white,
                ),
                child: Text(_submitting ? 'Submitting...' : 'Submit Report'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
