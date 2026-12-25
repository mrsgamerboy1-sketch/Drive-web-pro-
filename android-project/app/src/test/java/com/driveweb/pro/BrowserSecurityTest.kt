package com.driveweb.pro

import com.driveweb.pro.browser.security.UrlDecision
import com.driveweb.pro.browser.security.UrlSecurityValidator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BrowserSecurityTest {

    @Test
    fun blocksDangerousExecutionSchemes() {
        assertTrue(UrlSecurityValidator.evaluate("javascript:alert(1)") is UrlDecision.Block)
        assertTrue(UrlSecurityValidator.evaluate("file:///etc/passwd") is UrlDecision.Block)
        assertTrue(UrlSecurityValidator.evaluate("data:text/html,<h1>Hi</h1>") is UrlDecision.Block)
    }

    @Test
    fun allowsStandardHttpsNavigation() {
        val result = UrlSecurityValidator.evaluate("https://developer.android.com/training/cars")
        assertEquals(UrlDecision.AllowInWebView, result)
    }

    @Test
    fun identifiesKnownTrackerSubdomains() {
        assertTrue(UrlSecurityValidator.isKnownTrackerHost("ad.doubleclick.net"))
        assertFalse(UrlSecurityValidator.isKnownTrackerHost("developer.android.com"))
    }
}
