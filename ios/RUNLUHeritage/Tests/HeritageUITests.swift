import XCTest

final class HeritageUITests: XCTestCase {
    @MainActor
    func testThreeNativeBoardsAndGomokuWin() throws {
        let app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_CA"]
        app.launch()
        for (id, turn) in [("block", "Blue to move"), ("herd", "Blue to move"), ("gomoku", "Black to move")] {
            let entry = app.buttons["game-\(id)"].firstMatch
            if !entry.isHittable { app.swipeUp() }
            XCTAssertTrue(entry.waitForExistence(timeout: 10))
            entry.tap()
            let board = app.descendants(matching: .any)["game-board"].firstMatch
            XCTAssertTrue(board.waitForExistence(timeout: 10))
            XCTAssertTrue(app.staticTexts[turn].exists)
            let computer = app.buttons["Vs computer"].firstMatch
            let two = app.buttons["Two players"].firstMatch
            let normal = app.buttons["Normal"].firstMatch
            XCTAssertTrue(computer.exists)
            XCTAssertTrue(two.exists)
            XCTAssertTrue(normal.exists)
            XCTAssertTrue(computer.isSelected)
            XCTAssertTrue(normal.isSelected)
            attach(app, name: "\(id)-computer-controls")
            if id == "herd" {
                XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH %@", "Experimental reconstruction")).firstMatch.exists)
            }
            if id == "gomoku" {
                let advanced = app.buttons["Advanced"].firstMatch
                if !advanced.isHittable { app.swipeUp(velocity: .slow) }
                advanced.tap()
                XCTAssertTrue(advanced.isSelected)
                two.tap()
                XCTAssertTrue(two.isSelected)
                XCTAssertFalse(advanced.exists)
                XCTAssertFalse(app.buttons["Black"].exists)
                attach(app, name: "gomoku-two-player-controls")
                if !board.isHittable { app.swipeUp(velocity: .slow) }
                for move in [0,15,1,17,2,19,3,21,4] {
                    let x = CGFloat(20 + 20 * (move % 15)) / 320
                    let y = CGFloat(20 + 20 * (move / 15)) / 320
                    board.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap()
                }
                XCTAssertTrue(app.staticTexts["Black wins"].waitForExistence(timeout: 6))
                attach(app, name: "gomoku-native-win")
                if !computer.isHittable { app.swipeDown(velocity: .slow) }
                computer.tap()
                let confirm = app.buttons["Restart game"]
                XCTAssertTrue(confirm.waitForExistence(timeout: 6))
                app.buttons["Cancel"].tap()
                XCTAssertTrue(app.staticTexts["Black wins"].exists)
            }
            app.navigationBars.buttons.element(boundBy: 0).tap()
        }
        app.terminate()
        app.launch()
        let gomoku = app.buttons["game-gomoku"].firstMatch
        if !gomoku.isHittable { app.swipeUp() }
        gomoku.tap()
        XCTAssertTrue(app.staticTexts["Black wins"].waitForExistence(timeout: 8))
        XCTAssertTrue(app.buttons["Two players"].isSelected)
        app.buttons["Vs computer"].tap()
        XCTAssertTrue(app.buttons["Restart game"].waitForExistence(timeout: 6))
        app.buttons["Restart game"].tap()
        XCTAssertTrue(app.staticTexts["Black to move"].waitForExistence(timeout: 8))
        XCTAssertTrue(app.buttons["Advanced"].isSelected)
        app.buttons["White"].tap()
        XCTAssertTrue(app.staticTexts["White to move"].waitForExistence(timeout: 8))
        app.buttons["Black"].tap()
        XCTAssertTrue(app.buttons["Restart game"].waitForExistence(timeout: 6))
        app.buttons["Cancel"].tap()
        XCTAssertTrue(app.buttons["White"].isSelected)
    }
    @MainActor
    func testFiveLocaleSwitchThroughSettings() throws {
        let app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_CA"]
        app.launch()
        let locales = [
            ("简体中文", "设置", "语言", "关闭", "润庐传统棋苑", "憋死牛"),
            ("繁體中文", "設定", "語言", "關閉", "潤廬傳統棋苑", "憋死牛"),
            ("Français", "Réglages", "Langue", "Fermer", "RUNLU HERITAGE", "Block the Bull"),
            ("Español", "Ajustes", "Idioma", "Cerrar", "RUNLU HERITAGE", "Block the Bull"),
            ("English", "Settings", "Language", "Close", "RUNLU HERITAGE", "Block the Bull")
        ]
        var settings = "Settings"
        var language = "Language"
        for (label, nextSettings, nextLanguage, close, title, _) in locales {
            let open = app.buttons[settings].firstMatch
            XCTAssertTrue(open.waitForExistence(timeout: 10))
            open.tap()
            let picker = app.buttons[language].firstMatch
            if picker.waitForExistence(timeout: 3) { picker.tap() }
            else {
                let row = app.staticTexts[language].firstMatch
                XCTAssertTrue(row.waitForExistence(timeout: 5))
                row.tap()
            }
            let choice = app.buttons[label].firstMatch
            if choice.waitForExistence(timeout: 3) { choice.tap() }
            else {
                let text = app.staticTexts[label].firstMatch
                XCTAssertTrue(text.waitForExistence(timeout: 5))
                text.tap()
            }
            let closeButton = app.buttons[close].firstMatch
            XCTAssertTrue(closeButton.waitForExistence(timeout: 8))
            closeButton.tap()
            XCTAssertTrue(app.staticTexts[title].firstMatch.waitForExistence(timeout: 8))
            XCTAssertTrue(app.buttons[nextSettings].firstMatch.exists)
            XCTAssertTrue(app.buttons["game-block"].firstMatch.exists)
            attach(app, name: "home-\(label)")
            settings = nextSettings
            language = nextLanguage
            if label == "繁體中文" {
                app.terminate()
                app.launch()
                XCTAssertTrue(app.staticTexts[title].firstMatch.waitForExistence(timeout: 8))
                XCTAssertTrue(app.buttons[nextSettings].firstMatch.exists)
            }
        }
    }

    @MainActor
    private func attach(_ app: XCUIApplication, name: String) {
        let screenshot = XCTAttachment(screenshot: app.screenshot())
        screenshot.name = name
        screenshot.lifetime = .keepAlways
        add(screenshot)
    }

}
