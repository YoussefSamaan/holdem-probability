import unittest

from holdem import Result, odds


class HoldemTest(unittest.TestCase):
    def test_exact_streets(self):
        cards = "As Ks Qs 7h 2d Jc 9s".split()
        for n, wins, ties, losses in [
            (2, 1389004215, 34610976, 673957209),
            (3, 150077828, 2864874, 56814538),
            (5, 615678, 10976, 443536),
            (6, 24241, 396, 20903),
            (7, 356, 9, 625),
        ]:
            with self.subTest(cards=cards[:n]):
                self.assertEqual(odds(cards[:n]), Result(
                    wins, ties, losses, "lookup" if n <= 3 else "enumeration"
                ))

    def test_suit_and_order_invariance(self):
        for board in ["Ah", "Qd", "Qh", "Qs"]:
            self.assertEqual(odds(["As", "Kh", board]), odds(["Kh", "As", board]))
        self.assertEqual(odds(["as", "10h", "Jh"]), odds(["Tc", "Ad", "Jc"]))

    def test_three_players(self):
        self.assertEqual(odds("As Ks Qs 7h 2d Jc 9s".split(), 3),
                         Result(54984, 2826, 389175, "enumeration"))

    def test_board_plays(self):
        cards = "2c 3h As Ks Qs Js Ts".split()
        for players in [2, 3, 4, 10]:
            result = odds(cards, players, trials=100)
            self.assertEqual(result.exact, players <= 3)
            self.assertEqual(result.probabilities, (0, 1, 0))

    def test_sampling(self):
        for players, cards in [(3, ["Ac", "Ad"]), (4, ["7s", "3d", "5s", "5h", "Ks"])]:
            result = odds(cards, players, trials=500, seed=11)
            self.assertFalse(result.exact)
            self.assertEqual(result.total, 500)
            self.assertEqual(result, odds(cards, players, trials=500, seed=11))

    def test_invalid_inputs(self):
        for cards in [["As"], ["As", "as"], ["Ts", "10s"], ["2d", "Ac", "Zc"]]:
            with self.assertRaises(ValueError):
                odds(cards)
        for kwargs in [{"players": 1}, {"players": 11}, {"trials": 0}]:
            with self.assertRaises(ValueError):
                odds(["As", "Ks"], **kwargs)


if __name__ == "__main__":
    unittest.main()
