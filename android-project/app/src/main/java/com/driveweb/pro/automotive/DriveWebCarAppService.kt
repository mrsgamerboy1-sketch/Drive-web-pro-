package com.driveweb.pro.automotive

import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.R as CarAppR
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.validation.HostValidator

/**
 * Official Android Auto integration using Jetpack Car App Library.
 * NOTE: Android Auto prohibits arbitrary WebView browsing and unrestricted video
 * playback on front vehicle displays. Use DriveWebMediaService for audio while
 * driving and RearStereoActivity strictly for rear-seat passenger displays or parked use.
 */
class DriveWebCarAppService : CarAppService() {

    @SuppressLint("PrivateResource")
    override fun createHostValidator(): HostValidator {
        val isDebuggable = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        return if (isDebuggable) {
            HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
        } else {
            HostValidator.Builder(applicationContext)
                .addAllowedHosts(CarAppR.array.hosts_allowlist_sample)
                .build()
        }
    }

    override fun onCreateSession(): Session {
        return object : Session() {
            override fun onCreateScreen(intent: Intent): Screen {
                return CompanionHomeScreen(carContext)
            }
        }
    }
}
