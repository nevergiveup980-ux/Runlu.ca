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
            if id == "herd" {
                XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH %@", "Experimental reconstruction")).firstMatch.exists)
            }
            if id == "gomoku" {
                if !board.isHittable { app.swipeUp() }
                for move in [0,15,1,17,2,19,3,21,4] {
                    let x = CGFloat(20 + 20 * (move % 15)) / 320
                    let y = CGFloat(20 + 20 * (move / 15)) / 320
                    board.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap()
                }
                XCTAssertTrue(app.staticTexts["Black wins"].waitForExistence(timeout: 6))
                let screenshot = XCTAttachment(screenshot: app.screenshot())
                screenshot.name = "Gomoku native win"
                screenshot.lifetime = .keepAlways
                add(screenshot)
            }
            app.navigationBars.buttons.element(boundBy: 0).tap()
        }
        app.terminate()
        app.launch()
        let gomoku = app.buttons["game-gomoku"].firstMatch
        if !gomoku.isHittable { app.swipeUp() }
        gomoku.tap()
        XCTAssertTrue(app.staticTexts["Black wins"].waitForExistence(timeout: 8))
    }
}
