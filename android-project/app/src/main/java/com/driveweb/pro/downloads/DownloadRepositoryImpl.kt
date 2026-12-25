package com.driveweb.pro.downloads

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.webkit.MimeTypeMap
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DownloadRepositoryImpl @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private val systemManager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

    fun enqueue(url: String, suggestedFilename: String, mimeType: String?): Long {
        val parsed = Uri.parse(url)
        require(parsed.scheme == "https" || parsed.scheme == "http") {
            "Only HTTP(S) URLs may be handed to DownloadManager"
        }

        val resolvedMime = mimeType?.takeIf { it.isNotBlank() }
            ?: MimeTypeMap.getFileExtensionFromUrl(suggestedFilename)
                .let { MimeTypeMap.getSingleton().getMimeTypeFromExtension(it.lowercase()) }
            ?: "application/octet-stream"

        val request = DownloadManager.Request(parsed).apply {
            setTitle(suggestedFilename)
            setMimeType(resolvedMime)
            setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                "DriveWebPro/$suggestedFilename"
            )
            setAllowedOverMetered(true)
            setAllowedOverRoaming(false)
        }
        return systemManager.enqueue(request)
    }
}
