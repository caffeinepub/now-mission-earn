import Set "mo:core/Set";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";

import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import Iter "mo:core/Iter";


actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserSignupData = {
    firstName : Text;
    lastName : Text;
    email : Text;
    phone : Text;
    passwordHash : Text;
    ownReferralCode : Text;
    referredByCode : Text;
    createdAt : Time.Time;
  };

  public type UserProfile = {
    id : Nat;
    firstName : Text;
    lastName : Text;
    email : Text;
    phone : Text;
    ownReferralCode : Text;
    referralCount : Nat;
    createdAt : Time.Time;
  };

  public type AdminSettings = {
    noticeText : Text;
    telegramGroupLink : Text;
    telegramChannelLink : Text;
    telegramPrivateSupportLink : Text;
    telegramMeetingGroupLink : Text;
    facebookLink : Text;
    gmailLink : Text;
    instagramLink : Text;
    telegramLink : Text;
    activationBannerText : Text;
    activationBannerLink : Text;
    welcomeTitle : Text;
    welcomeText : Text;
    footerAboutText : Text;
  };

  var nextUserId = 1;
  let users = Map.empty<Nat, UserSignupData>();
  let emailToUserId = Map.empty<Text, Nat>();
  let referralCodeToUserId = Map.empty<Text, Nat>();
  let sessionTokenToUserId = Map.empty<Text, Nat>();
  let sessionTokenToPrincipal = Map.empty<Text, Principal>();
  let principalToUserId = Map.empty<Principal, Nat>();
  let existingReferralCodes = Set.empty<Text>();

  // Kept for upgrade compatibility with previous version
  let adminReferralCodes = Set.singleton("ADMIN2024");

  // Track if the admin code has been used (first account created)
  var adminCodeUsed = false;
  // Track the first user's referral code (only valid code after first signup)
  var firstUserReferralCode : ?Text = null;
  var firstUserPrincipal : ?Principal = null;

  var adminSettings : AdminSettings = {
    noticeText = "";
    telegramGroupLink = "";
    telegramChannelLink = "";
    telegramPrivateSupportLink = "";
    telegramMeetingGroupLink = "";
    facebookLink = "";
    gmailLink = "";
    instagramLink = "";
    telegramLink = "";
    activationBannerText = "";
    activationBannerLink = "";
    welcomeTitle = "";
    welcomeText = "";
    footerAboutText = "";
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  func generateReferralCode(userId : Nat) : Text {
    "REF" # userId.toText() # Time.now().toText();
  };

  func getReferralCount(referralCode : Text) : Nat {
    var count = 0;
    for ((_, user) in users.entries()) {
      if (user.referredByCode == referralCode) {
        count += 1;
      };
    };
    count;
  };

  // Public signup - no authorization needed (open to guests)
  public shared ({ caller }) func signup(firstName : Text, lastName : Text, email : Text, phone : Text, passwordHash : Text, referralCode : Text) : async Nat {
    if (not validateReferralCodeInternal(referralCode)) {
      Runtime.trap("Invalid referral code");
    };
    if (emailToUserId.containsKey(email)) {
      Runtime.trap("Email already exists");
    };

    let userId = nextUserId;
    nextUserId += 1;

    let newReferralCode = generateReferralCode(userId);

    let newUser : UserSignupData = {
      firstName;
      lastName;
      email;
      phone;
      passwordHash;
      ownReferralCode = newReferralCode;
      referredByCode = referralCode;
      createdAt = Time.now();
    };

    existingReferralCodes.add(newReferralCode);
    users.add(userId, newUser);
    emailToUserId.add(email, userId);
    referralCodeToUserId.add(newReferralCode, userId);
    principalToUserId.add(caller, userId);

    // Assign role based on whether this is the first user
    if (not adminCodeUsed) {
      // First user becomes admin
      adminCodeUsed := true;
      firstUserReferralCode := ?newReferralCode;
      firstUserPrincipal := ?caller;
      AccessControl.assignRole(accessControlState, caller, caller, #admin);
    } else {
      // Subsequent users get user role
      AccessControl.assignRole(accessControlState, caller, caller, #user);
    };

    userId;
  };

  // Public login - assigns role if user exists but doesn't have one yet
  public shared ({ caller }) func login(email : Text, passwordHash : Text) : async (Text, Nat) {
    let userId = switch (emailToUserId.get(email)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?id) { id };
    };

    let user = switch (users.get(userId)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?user) { user };
    };

    if (user.passwordHash != passwordHash) {
      Runtime.trap("Invalid credentials");
    };

    let sessionToken = "sessionToken-" # userId.toText() # "-" # Time.now().toText();
    sessionTokenToUserId.add(sessionToken, userId);
    sessionTokenToPrincipal.add(sessionToken, caller);
    principalToUserId.add(caller, userId);

    // Ensure user has appropriate role assigned
    let currentRole = AccessControl.getUserRole(accessControlState, caller);
    if (currentRole == #guest) {
      // Check if this is the first user (admin)
      switch (firstUserPrincipal) {
        case (?adminPrincipal) {
          if (caller == adminPrincipal) {
            AccessControl.assignRole(accessControlState, caller, caller, #admin);
          } else {
            AccessControl.assignRole(accessControlState, caller, caller, #user);
          };
        };
        case (null) {
          // Shouldn't happen, but assign user role as fallback
          AccessControl.assignRole(accessControlState, caller, caller, #user);
        };
      };
    };

    (sessionToken, userId);
  };

  // Logout - verify caller owns the session token and has user permission
  public shared ({ caller }) func logout(sessionToken : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can logout");
    };
    
    switch (sessionTokenToPrincipal.get(sessionToken)) {
      case (null) { Runtime.trap("Session token not found") };
      case (?owner) {
        if (owner != caller) {
          Runtime.trap("Unauthorized: Cannot logout another user's session");
        };
        sessionTokenToUserId.remove(sessionToken);
        sessionTokenToPrincipal.remove(sessionToken);
      };
    };
  };

  // Get user profile - users can view their own, admins can view any
  public query ({ caller }) func getUserProfile(userId : Nat) : async UserProfile {
    let user = switch (users.get(userId)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?user) { user };
    };

    // Check if caller is viewing their own profile or is an admin
    let callerUserId = principalToUserId.get(caller);
    
    let isOwnProfile = switch (callerUserId) {
      case (?id) { id == userId };
      case (null) { false };
    };
    
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);

    if (not isOwnProfile and not isAdmin) {
      Runtime.trap("Unauthorized: Can only view your own profile unless you are an admin");
    };

    {
      id = userId;
      firstName = user.firstName;
      lastName = user.lastName;
      email = user.email;
      phone = user.phone;
      ownReferralCode = user.ownReferralCode;
      referralCount = getReferralCount(user.ownReferralCode);
      createdAt = user.createdAt;
    };
  };

  // Admin-only function to get all users
  public query ({ caller }) func getAllUsers() : async [(Nat, UserProfile)] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all users");
    };
    users.toArray().map(
      func((userId, user)) {
        (
          userId,
          {
            id = userId;
            firstName = user.firstName;
            lastName = user.lastName;
            email = user.email;
            phone = user.phone;
            ownReferralCode = user.ownReferralCode;
            referralCount = getReferralCount(user.ownReferralCode);
            createdAt = user.createdAt;
          },
        );
      }
    );
  };

  public shared ({ caller }) func getUserIdFromSessionToken(sessionToken : Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can access session tokens");
    };
    
    switch (sessionTokenToPrincipal.get(sessionToken)) {
      case (null) { Runtime.trap("Session token not found") };
      case (?owner) {
        if (owner != caller) {
          Runtime.trap("Unauthorized: Cannot access another user's session");
        };
        switch (sessionTokenToUserId.get(sessionToken)) {
          case (null) { Runtime.trap("Session token not found") };
          case (?userId) { userId };
        };
      };
    };
  };

  // Validate referral code (public query)
  public query ({ caller }) func validateReferralCode(referralCode : Text) : async Bool {
    validateReferralCodeInternal(referralCode);
  };

  // Helper to validate referral code logic
  func validateReferralCodeInternal(referralCode : Text) : Bool {
    // Before first signup: only ADMIN2024 is valid
    if (not adminCodeUsed) {
      return referralCode == "ADMIN2024";
    };
    // After first signup: only existing user referral codes are valid (not ADMIN2024)
    existingReferralCodes.contains(referralCode);
  };

  // Admin-only: Update admin settings
  public shared ({ caller }) func setAdminSettings(settings : AdminSettings) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update settings");
    };
    adminSettings := settings;
  };

  // Public query for anyone to get admin settings
  public query ({ caller }) func getAdminSettings() : async AdminSettings {
    adminSettings;
  };

  // Check if this email would be the first user (admin)
  public query ({ caller }) func isFirstUser(email : Text) : async Bool {
    // Returns true if no users exist yet and email is not taken
    // OR if email is not taken (for UI purposes)
    not emailToUserId.containsKey(email) and not adminCodeUsed;
  };

  // Required by instructions - get caller's user profile from userProfiles map
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  // Required by instructions - save caller's user profile to userProfiles map
  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };
};
